import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const derive = (secret: string, use: string) => Buffer.from(hkdfSync("sha256", secret, "catalog-check", use, 32));

export type Claims = Record<string, unknown> & { exp: number };

export function signJwt(claims: Claims, key: string | Buffer): string {
  const body = `${b64(JSON.stringify({ alg: "HS256", typ: "JWT" }))}.${b64(JSON.stringify(claims))}`;
  return `${body}.${createHmac("sha256", key).update(body).digest("base64url")}`;
}

export function verifyJwt(token: string, key: string | Buffer, now = Date.now() / 1000): Claims | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const head = JSON.parse(Buffer.from(parts[0], "base64url").toString());
    if (head.alg !== "HS256") return null;
    const want = createHmac("sha256", key).update(`${parts[0]}.${parts[1]}`).digest();
    const got = Buffer.from(parts[2], "base64url");
    if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
    const c = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    if (typeof c.exp !== "number" || c.exp < now) return null;
    if (typeof c.nbf === "number" && c.nbf > now + 60) return null;
    return c;
  } catch {
    return null;
  }
}

export type Session = { store: string; user: string; owner: boolean };
export const storeOf = (context: unknown) => /^stores\/([a-z0-9]{4,32})$/.exec(String(context))?.[1] ?? null;

/** BigCommerce 가 보낸 서명된 요청을 확인한다. */
export function readPayload(token: string | null, secret: string, clientId: string) {
  const c = token ? verifyJwt(token, secret) : null;
  const store = c && storeOf(c.sub);
  if (!c || !store || c.iss !== "bc" || c.aud !== clientId) return null;
  const id = (v: unknown) => String((v as { id?: unknown } | null)?.id ?? "");
  const email = (c.user as { email?: unknown } | null)?.email;
  return { store, user: id(c.user), owner: id(c.owner), email: typeof email === "string" ? email : "" };
}

const SESSION_HOURS = 12;
export const makeSession = (s: Session, secret: string) =>
  signJwt({ ...s, exp: Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600 }, derive(secret, "session"));
export function readSession(token: string, secret: string): Session | null {
  const c = verifyJwt(token, derive(secret, "session"));
  return c && typeof c.store === "string" && typeof c.owner === "boolean" ? { store: c.store, user: String(c.user ?? ""), owner: c.owner } : null;
}

export const gateOf = (secret: string) => derive(secret, "db-gate").toString("hex");
export const storeKey = (secret: string, store: string) => createHmac("sha256", derive(secret, "store-key")).update(store).digest("hex");

export function seal(text: string, secret: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", derive(secret, "token"), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), body].map(b64).join(".");
}
export function unseal(sealed: string, secret: string): string {
  const [iv, tag, body] = sealed.split(".").map((x) => Buffer.from(x, "base64url"));
  const d = createDecipheriv("aes-256-gcm", derive(secret, "token"), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(body), d.final()]).toString("utf8");
}
