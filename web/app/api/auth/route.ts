import { APP_URL, BC_LOGIN, CLIENT_ID, clientSecret } from "@/lib/server/config";
import { seen } from "@/lib/server/conf";
import { makeSession, storeOf } from "@/lib/server/crypto";
import { saveToken } from "@/lib/server/tokens";

const fail = (code: string) => Response.redirect(`${APP_URL}/#e=${code}`, 302);

/** 설치: 임시 코드를 접근 토큰으로 바꿔 암호화해 저장한다. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const code = q.get("code"), scope = q.get("scope") ?? "", context = q.get("context");
  if (!code || !storeOf(context)) return fail("install");
  try {
    const r = await fetch(`${BC_LOGIN}/oauth2/token`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: CLIENT_ID, client_secret: clientSecret(), code, scope, context,
        grant_type: "authorization_code", redirect_uri: `${APP_URL}/api/auth`,
      }),
      cache: "no-store",
    });
    if (!r.ok) {
      console.error("catalog-check oauth", r.status);
      return fail("install");
    }
    const j = await r.json();
    const store = storeOf(j.context);
    if (!store || typeof j.access_token !== "string") return fail("install");
    if (!String(j.scope).split(" ").includes("store_v2_products")) return fail("scope");
    await saveToken(store, j.access_token);
    // 설치는 주인이나 설치를 허락받은 사람만 할 수 있다. 응답에 주인이 있으면 비교하고, 없으면 이번에만 주인으로 본다.
    const user = String(j.user?.id ?? ""), owner = j.owner?.id === undefined || String(j.owner.id) === user;
    if (user) await seen(store, user, String(j.user?.email ?? "")).catch(() => console.error("catalog-check seen"));
    // 주소의 # 뒤는 서버로 전송되지 않는다. 화면이 읽은 뒤 바로 지운다.
    return Response.redirect(`${APP_URL}/#s=${makeSession({ store, user, owner }, clientSecret())}`, 302);
  } catch (e) {
    console.error("catalog-check install", e instanceof Error ? e.message : "unknown");
    return fail("install");
  }
}
