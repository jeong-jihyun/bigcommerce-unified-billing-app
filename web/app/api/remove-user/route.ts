import { CLIENT_ID, clientSecret } from "@/lib/server/config";
import { readPayload } from "@/lib/server/crypto";

/** 사용자별로 저장하는 정보가 아직 없어 확인만 한다. */
export async function GET(req: Request) {
  const p = readPayload(new URL(req.url).searchParams.get("signed_payload_jwt"), clientSecret(), CLIENT_ID);
  return p ? Response.json({ ok: true }) : Response.json({ error: "denied" }, { status: 401 });
}
