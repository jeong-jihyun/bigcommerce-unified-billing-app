import "server-only";
import type { Applied } from "../changes";
import { clientSecret, SUPABASE_KEY, SUPABASE_URL } from "./config";
import { gateOf, storeKey } from "./crypto";

async function call<X>(op: "list" | "get" | "add", store: string, extra: { p_rows?: Applied[]; p_id?: string } = {}): Promise<X> {
  const secret = clientSecret();
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/cat_log`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_gate: gateOf(secret), p_op: op, p_key: storeKey(secret, store), ...extra }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`history ${op} failed: ${r.status}`);
  return r.json();
}
export const listHistory = (store: string) => call<Applied[]>("list", store);
export const getHistory = (store: string, id: string) => call<Applied | null>("get", store, { p_id: id });
/** 기록을 더한다. undoneId 를 주면 그 기록을 "되돌림"으로 표시한다. */
export const addHistory = (store: string, rows: Applied[], undoneId?: string) =>
  call<string>("add", store, { p_rows: rows, ...(undoneId ? { p_id: undoneId } : {}) });
