import "server-only";

// 공개되어도 되는 값. 비밀은 BC_CLIENT_SECRET 하나뿐이고 Vercel 환경 변수에만 둔다.
const test = process.env.NODE_ENV === "test" || process.env.CC_LOCAL_TEST === "1";
const over = (name: string, value: string) => (test && process.env[name]) || value;

export const CLIENT_ID = over("BC_CLIENT_ID", "9mrtpsm4cibckelbx0wkkpcurrtcz9x");
export const APP_URL = over("APP_URL", "https://catalog-check.vercel.app");
export const BC_LOGIN = over("BC_LOGIN", "https://login.bigcommerce.com");
export const BC_API = over("BC_API", "https://api.bigcommerce.com");
export const SUPABASE_URL = over("SUPABASE_URL", "https://vvnbwfkmjaxgwjfrrbvk.supabase.co");
export const SUPABASE_KEY = "sb_publishable_euxWhCbSijGQmKVjqc5imQ_sxpbcxJ_";

export function clientSecret(): string {
  const s = process.env.BC_CLIENT_SECRET?.trim();
  if (!s) throw new Error("BC_CLIENT_SECRET is not set");
  return s;
}
