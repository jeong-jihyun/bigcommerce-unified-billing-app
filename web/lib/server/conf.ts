import "server-only";
import type { Draft } from "../changes";
import { type Policy, readPolicy } from "../policy";
import type { Member } from "../store-info";
import { clientSecret, SUPABASE_KEY, SUPABASE_URL } from "./config";
import { gateOf, seal, type Session, storeKey, unseal } from "./crypto";

type Op = "state" | "role" | "seen" | "allow" | "forget" | "policy" | "draft_put" | "draft_del";
async function call<X>(op: Op, store: string, p_data?: unknown, p_user?: string): Promise<X> {
  const secret = clientSecret();
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/cat_conf`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_gate: gateOf(secret), p_op: op, p_key: storeKey(secret, store), p_data: p_data ?? null, p_user: p_user ?? null }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`conf ${op} failed: ${r.status}`);
  return r.json();
}

type Raw = { policy: unknown; drafts: Draft[]; members: Member[] };
export async function readState(s: Session) {
  const raw = await call<Raw>("state", s.store);
  const me = { id: s.user, owner: s.owner, can: s.owner || !!raw.members.find((m) => m.id === s.user)?.can };
  const members = raw.members.map((m) => ({ id: m.id, label: open(m.label), can: s.owner && m.can }));
  return { policy: readPolicy(raw.policy), drafts: raw.drafts, members, me };
}
function open(label: string) {
  try { return unseal(label, clientSecret()); } catch { return ""; }
}
export const mayApply = async (s: Session) => s.owner || !!(await call<{ can: boolean } | null>("role", s.store, undefined, s.user))?.can;
/** 앱을 연 사람을 적어 둔다. 이메일은 암호화한다. */
export const seen = (store: string, user: string, label: string) => call("seen", store, { label: seal(label.slice(0, 200), clientSecret()) }, user);
export const allow = (store: string, user: string, can: boolean) => call("allow", store, { can }, user);
export const forget = (store: string, user: string) => call("forget", store, undefined, user);
export const savePolicy = (store: string, p: Policy) => call("policy", store, p);
export const putDrafts = (store: string, d: Draft[]) => call("draft_put", store, d);
export const dropDrafts = (store: string, d: { id: string; after?: unknown }[]) => call("draft_del", store, d);
