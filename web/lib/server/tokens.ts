import "server-only";
import { clientSecret, SUPABASE_KEY, SUPABASE_URL } from "./config";
import { gateOf, seal, storeKey, unseal } from "./crypto";

async function call(op: "put" | "get" | "delete", store: string, token?: string): Promise<string | null> {
  const secret = clientSecret();
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/cat_store`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_gate: gateOf(secret), p_op: op, p_key: storeKey(secret, store), p_token: token ?? null }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`token store ${op} failed: ${r.status}`);
  return r.json();
}
export const saveToken = async (store: string, token: string) => void (await call("put", store, seal(token, clientSecret())));
export const dropToken = async (store: string) => void (await call("delete", store));
export async function loadToken(store: string): Promise<string | null> {
  const v = await call("get", store);
  return v ? unseal(v, clientSecret()) : null;
}
