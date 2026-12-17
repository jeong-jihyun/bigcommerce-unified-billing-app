import { APP_URL, CLIENT_ID, clientSecret } from "@/lib/server/config";
import { seen } from "@/lib/server/conf";
import { makeSession, readPayload } from "@/lib/server/crypto";

/** 관리 화면에서 앱을 열 때 */
export async function GET(req: Request) {
  const p = readPayload(new URL(req.url).searchParams.get("signed_payload_jwt"), clientSecret(), CLIENT_ID);
  if (!p) return Response.redirect(`${APP_URL}/#e=open`, 302);
  const owner = p.user !== "" && p.user === p.owner;
  try { if (p.user) await seen(p.store, p.user, p.email); } catch (e) {
    console.error("catalog-check seen", e instanceof Error ? e.message : "unknown"); // 이름을 못 적어도 앱은 열린다
  }
  return Response.redirect(`${APP_URL}/#s=${makeSession({ store: p.store, user: p.user, owner }, clientSecret())}`, 302);
}
