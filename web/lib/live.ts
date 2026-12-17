import type { Applied, Draft, Failure } from "./changes";
import type { Policy, PolicyPatch } from "./policy";
import type { Me, Member, StoreInfo } from "./store-info";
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
  constructor(public problem: Problem | "denied") { super(problem); }
}

async function call<X>(path: string, init?: RequestInit): Promise<X> {
  let r: Response;
  try {
    r = await fetch(path, { ...init, headers: { Authorization: `Bearer ${session}`, "Content-Type": "application/json" } });
  } catch { throw new LiveError("failed"); }
  if (r.status === 401) throw new LiveError("expired");
  if (r.status === 403) throw new LiveError("denied"); // 그사이 권한이 바뀐 경우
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

export type State = { policy: Policy; drafts: Draft[]; members: Member[]; me: Me; log: Applied[] };
/** 서버에 있는 이력·수정안·설정을 읽는다. 이 브라우저에만 남아 있던 것이 있으면 함께 올린다. */
export async function syncState(localLog: Applied[], localDrafts: Draft[]): Promise<State> {
  const now = await call<State>("/api/state");
  const known = new Set(now.log.map((a) => a.id)), open = new Set(now.drafts.map((d) => d.id));
  const log = localLog.filter((a) => !known.has(a.id)).slice(0, 500);
  const drafts = localDrafts.filter((d) => !open.has(d.id)).slice(0, 500);
  return log.length + drafts.length ? call<State>("/api/state", { method: "POST", body: JSON.stringify({ log, drafts }) }) : now;
}
const send = <X,>(path: string, body: object) => call<X>(path, { method: "POST", body: JSON.stringify(body) });
export const sendDrafts = (put: Draft[], remove: string[]) => send("/api/drafts", { put: put.map((d) => ({ ...d, failure: undefined })), remove });
export const sendPolicy = (c: PolicyPatch) => send<{ policy: Policy }>("/api/policy", c);
export const sendMember = (id: string, can: boolean) => send("/api/members", { id, can });
