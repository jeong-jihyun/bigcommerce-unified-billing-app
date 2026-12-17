import type { Draft } from "@/lib/changes";
import { HttpError, readBody, requireStore, respond } from "@/lib/server/bc";
import { dropDrafts, putDrafts } from "@/lib/server/conf";
import { parseDraft } from "@/lib/server/parse";

/** 수정안 저장과 빼기. 쇼핑몰은 바뀌지 않으므로 직원도 할 수 있다. */
export const POST = (req: Request) =>
  respond(async () => {
    const s = await requireStore(req);
    const { put, remove } = await readBody(req);
    if (!Array.isArray(put) || !Array.isArray(remove) || put.length + remove.length > 500) throw new HttpError(400, "bad");
    const next = put.map(parseDraft);
    if (next.some((d) => !d) || remove.some((x) => typeof x !== "string")) throw new HttpError(400, "bad");
    if (remove.length) await dropDrafts(s.store, remove.map((id) => ({ id })));
    if (next.length) await putDrafts(s.store, (next as Draft[]).map((d) => ({ ...d, by: s.user })));
    return { ok: true };
  });
