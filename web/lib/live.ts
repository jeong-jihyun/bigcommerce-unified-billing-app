import type { Applied, Draft, Failure } from "./changes";
import type { StoreInfo } from "./store-info";
import type { Product } from "./types";

// 쇼핑몰 안에서 열렸을 때의 출입증. 쿠키는 관리 화면 안(iframe)에서 막힐 수 있어 쓰지 않는다.
const KEY = "cc_session";
let session: string | null = null;

/** 주소의 # 뒤에서 출입증을 꺼내고 주소에서 바로 지운다. */
export function readEntry(): { live: boolean; problem: Problem | null } {
  const h = new URLSearchParams(location.hash.slice(1));
  const s = h.get("s"), e = h.get("e");
  if (s || e) window.history.replaceState(null, "", location.pathname + location.search);
  try {
    if (s) sessionStorage.setItem(KEY, s);
    session = s ?? sessionStorage.getItem(KEY);
  } catch {
    session = s;
  }
  if (e) return { live: true, problem: e === "install" || e === "scope" ? "install" : "expired" };
  return { live: !!session, problem: null };
}

export type Problem = "expired" | "install" | "failed";
export class LiveError extends Error {
  constructor(public problem: Problem) { super(problem); }
}

async function call<X>(path: string, init?: RequestInit): Promise<X> {
  let r: Response;
  try {
    r = await fetch(path, { ...init, headers: { Authorization: `Bearer ${session}`, "Content-Type": "application/json" } });
  } catch { throw new LiveError("failed"); }
  if (r.status === 401) throw new LiveError("expired");
  if (!r.ok) throw new LiveError("failed");
  return r.json();
}

export const fetchStore = () => call<StoreInfo>("/api/store");
export async function fetchProducts(onRead: (read: number, total: number) => void): Promise<Product[]> {
  const all = new Map<number, Product>();
  for (let page = 1, pages = 1; page <= pages; page++) {
    const j = await call<{ products: Product[]; total: number; pages: number }>(`/api/products?page=${page}`);
    for (const p of j.products) all.set(p.id, p);
    pages = j.pages;
    onRead(all.size, j.total);
  }
  return [...all.values()];
}
type Saved = { product?: Product; entry?: Applied; failure?: Failure; undoneAt?: number };
const post = (body: object) => call<Saved>("/api/apply", { method: "POST", body: JSON.stringify(body) });
export const sendDraft = (d: Draft) => post({ id: d.id, rule: d.rule, productId: d.productId, variantId: d.variantId, field: d.field, before: d.before, after: d.after });
export const sendUndo = (id: string) => post({ undo: true, id });

/** 서버의 이력을 읽는다. 이 브라우저에만 남아 있던 기록이 있으면 함께 올린다. */
export async function syncHistory(local: Applied[]): Promise<Applied[]> {
  const { log } = await call<{ log: Applied[] }>("/api/history");
  const known = new Set(log.map((a) => a.id));
  const missing = local.filter((a) => !known.has(a.id)).slice(0, 500);
  if (missing.length === 0) return log;
  return (await call<{ log: Applied[] }>("/api/history", { method: "POST", body: JSON.stringify({ log: missing }) })).log;
}
