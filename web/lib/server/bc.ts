import "server-only";
import { type Applied, applyDraft, type Draft, type Failure, revert } from "../changes";
import type { StoreInfo } from "../store-info";
import type { Product } from "../types";
import { BC_API, clientSecret } from "./config";
import { readSession, type Session } from "./crypto";
import { toProduct } from "./map";
import { loadToken } from "./tokens";

export class HttpError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

export type Ctx = Session & { token: string };
export async function requireStore(req: Request): Promise<Ctx> {
  const bearer = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const s = readSession(bearer, clientSecret());
  if (!s) throw new HttpError(401, "expired");
  const token = await loadToken(s.store);
  if (!token) throw new HttpError(401, "uninstalled");
  return { ...s, token };
}

export async function readBody(req: Request, max = 1_000_000): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > max) throw new HttpError(413, "large");
  let v: unknown;
  try { v = JSON.parse(text); } catch {}
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new HttpError(400, "bad");
  return v as Record<string, unknown>;
}

export function respond(fn: () => Promise<unknown>): Promise<Response> {
  return fn().then(
    (data) => Response.json(data, { headers: { "Cache-Control": "no-store" } }),
    (e) => {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error("catalog-check", e instanceof Error ? e.message : "unknown");
      return Response.json({ error: e instanceof HttpError ? e.code : "server" }, { status });
    },
  );
}

async function bc(ctx: Ctx, path: string, init: { method?: string; body?: unknown } = {}, tries = 3): Promise<Response> {
  const r = await fetch(`${BC_API}/stores/${ctx.store}${path}`, {
    method: init.method ?? "GET",
    headers: { "X-Auth-Token": ctx.token, Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (r.status === 429 && tries > 0) {
    const ms = Number(r.headers.get("x-rate-limit-time-reset-ms")) || 1000;
    if (ms <= 5000) {
      await new Promise((x) => setTimeout(x, ms + 50));
      return bc(ctx, path, init, tries - 1); // 429는 처리되지 않았다는 뜻이라 다시 보내도 두 번 저장되지 않는다
    }
  }
  return r;
}
async function get(ctx: Ctx, path: string) {
  const r = await bc(ctx, path);
  if (r.status === 401) throw new HttpError(401, "uninstalled");
  if (r.status === 403) throw new HttpError(403, "scope");
  if (r.status === 429) throw new HttpError(429, "busy");
  if (!r.ok) throw new HttpError(502, "bigcommerce");
  return r.status === 204 ? null : r.json();
}

export async function storeInfo(ctx: Ctx): Promise<StoreInfo> {
  const s = await get(ctx, "/v2/store");
  return { hash: ctx.store, name: String(s.name ?? ""), currency: String(s.currency ?? "USD"), weightUnit: String(s.weight_units ?? "") };
}

async function categories(ctx: Ctx): Promise<Map<number, string>> {
  const map = new Map<number, string>();
  try {
    for (let page = 1; page <= 10; page++) {
      const j = await get(ctx, `/v3/catalog/trees/categories?limit=250&page=${page}`);
      for (const c of j?.data ?? []) map.set(c.category_id, c.name);
      if (page >= (j?.meta?.pagination?.total_pages ?? 1)) break;
    }
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) throw e; // 분류 이름만 못 읽은 경우엔 점검을 계속한다
  }
  return map;
}

export async function productPage(ctx: Ctx, page: number) {
  const [j, cats] = await Promise.all([get(ctx, `/v3/catalog/products?include=variants,images&limit=50&sort=id&page=${page}`), categories(ctx)]);
  const p = j?.meta?.pagination ?? {};
  return {
    products: (j?.data ?? []).map((x: Record<string, unknown>) => toProduct(x, cats)) as Product[],
    total: Number(p.total ?? 0), pages: Number(p.total_pages ?? 1),
  };
}

async function readOne(ctx: Ctx, id: number): Promise<Product | null> {
  const r = await bc(ctx, `/v3/catalog/products/${id}?include=variants,images`);
  if (r.status === 404) return null;
  if (r.status === 401) throw new HttpError(401, "uninstalled");
  if (!r.ok) throw new HttpError(r.status === 429 ? 429 : 502, "busy");
  return toProduct((await r.json()).data, await categories(ctx));
}

export type ApplyResult = { product: Product; imageId?: number } | { failure: Failure; product?: Product };
export type Job = { mode: "apply"; draft: Draft } | { mode: "undo"; entry: Applied };

/** 최신 값을 다시 읽어 같을 때만 쓰기. 쓰고 나서 실제로 저장된 값을 다시 읽어 돌려준다. */
export async function applyToStore(ctx: Ctx, job: Job): Promise<ApplyResult> {
  const busy: ApplyResult = { failure: { kind: "busy" } };
  const d = job.mode === "apply" ? job.draft : job.entry;
  let latest: Product | null;
  try { latest = await readOne(ctx, d.productId); } catch (e) {
    if (e instanceof HttpError && e.status === 401) throw e;
    return busy;
  }
  if (!latest) return { failure: { kind: "gone" } };
  const checked = job.mode === "apply" ? applyDraft([latest], job.draft) : revert([latest], job.entry);
  if ("failure" in checked) return { failure: checked.failure, product: latest };

  const base = `/v3/catalog/products/${d.productId}`;
  let r: Response;
  try {
    if (d.field !== "images") {
      const value = job.mode === "apply" ? job.draft.after : job.entry.before;
      r = await bc(ctx, d.variantId === undefined ? base : `${base}/variants/${d.variantId}`, { method: "PUT", body: { [d.field]: value } });
    } else if (job.mode === "apply") r = await bc(ctx, `${base}/images`, { method: "POST", body: { image_url: d.after, is_thumbnail: true } });
    else r = await bc(ctx, `${base}/images/${job.entry.imageId}`, { method: "DELETE" }); // 우리가 넣은 그 이미지만 지운다
  } catch { return busy; }
  if (r.status === 401) throw new HttpError(401, "uninstalled");
  if (!r.ok) {
    console.error("catalog-check write", job.mode, d.field, r.status);
    if (d.field === "sku" && (r.status === 409 || r.status === 422)) return { failure: { kind: "invalid", error: "skuTaken" } };
    if (r.status === 404) return { failure: { kind: "gone" } };
    if (r.status === 429 || r.status >= 500) return busy;
    return { failure: { kind: "rejected" } };
  }
  const added = d.field === "images" && job.mode === "apply" ? Number((await r.json().catch(() => null))?.data?.id) : NaN;
  const after = await readOne(ctx, d.productId).catch(() => null);
  return { product: after ?? checked.products[0], ...(added > 0 ? { imageId: added } : {}) };
}
