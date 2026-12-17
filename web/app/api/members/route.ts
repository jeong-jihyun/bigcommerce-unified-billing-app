import { HttpError, readBody, requireStore, respond } from "@/lib/server/bc";
import { allow } from "@/lib/server/conf";

/** 쇼핑몰 주인만 직원의 반영 권한을 바꾼다. */
export const POST = (req: Request) =>
  respond(async () => {
    const s = await requireStore(req);
    if (!s.owner) throw new HttpError(403, "role");
    const { id, can } = await readBody(req);
    if (typeof id !== "string" || !/^\d{1,20}$/.test(id) || typeof can !== "boolean") throw new HttpError(400, "bad");
    await allow(s.store, id, can);
    return { ok: true };
  });
