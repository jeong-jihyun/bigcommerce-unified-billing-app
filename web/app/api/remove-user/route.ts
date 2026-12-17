import { CLIENT_ID, clientSecret } from "@/lib/server/config";
import { forget } from "@/lib/server/conf";
import { readPayload } from "@/lib/server/crypto";

/** 쇼핑몰 주인이 직원의 앱 접근을 거두면 그 직원 정보를 지운다. */
export async function GET(req: Request) {
  const p = readPayload(new URL(req.url).searchParams.get("signed_payload_jwt"), clientSecret(), CLIENT_ID);
  if (!p) return Response.json({ error: "denied" }, { status: 401 });
  if (p.user) await forget(p.store, p.user);
  return Response.json({ ok: true });
}
