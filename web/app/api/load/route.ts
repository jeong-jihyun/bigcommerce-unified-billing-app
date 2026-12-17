import { APP_URL, CLIENT_ID, clientSecret } from "@/lib/server/config";
import { makeSession, readPayload } from "@/lib/server/crypto";

/** 관리 화면에서 앱을 열 때 */
export async function GET(req: Request) {
  const p = readPayload(new URL(req.url).searchParams.get("signed_payload_jwt"), clientSecret(), CLIENT_ID);
  if (!p) return Response.redirect(`${APP_URL}/#e=open`, 302);
  return Response.redirect(`${APP_URL}/#s=${makeSession(p, clientSecret())}`, 302);
}
