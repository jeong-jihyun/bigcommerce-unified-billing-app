import { CLIENT_ID, clientSecret } from "@/lib/server/config";
import { readPayload } from "@/lib/server/crypto";
import { dropToken } from "@/lib/server/tokens";

/** 앱을 지우면 저장한 토큰을 바로 없앤다. */
export async function GET(req: Request) {
  const p = readPayload(new URL(req.url).searchParams.get("signed_payload_jwt"), clientSecret(), CLIENT_ID);
  if (!p) return Response.json({ error: "denied" }, { status: 401 });
  await dropToken(p.store);
  return Response.json({ ok: true });
}
