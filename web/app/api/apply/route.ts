import type { Applied } from "@/lib/changes";
import { readValue } from "@/lib/changes";
import { applyToStore, HttpError, requireStore, respond } from "@/lib/server/bc";
import { addHistory, getHistory } from "@/lib/server/history";
import { parseDraft } from "@/lib/server/parse";

/** 쇼핑몰에는 이미 저장됐으므로, 이력 저장이 실패해도 결과는 돌려준다. 다음에 열 때 브라우저가 다시 올린다. */
async function record(store: string, entry: Applied, undoneId?: string) {
  for (let n = 0; n < 2; n++) {
    try { return void (await addHistory(store, [entry], undoneId)); } catch (e) {
      console.error("catalog-check history", e instanceof Error ? e.message : "unknown");
    }
  }
}

export const POST = (req: Request) =>
  respond(async () => {
    const ctx = await requireStore(req);
    const text = await req.text();
    if (text.length > 200_000) throw new HttpError(413, "large");
    let body: Record<string, unknown> | null = null;
    try { body = JSON.parse(text); } catch {}
    const at = Date.now();

    if (body?.undo === true) {
      // 되돌릴 값은 브라우저가 아니라 서버에 남긴 기록에서 읽는다.
      const a = typeof body.id === "string" ? await getHistory(ctx.store, body.id) : null;
      if (!a || a.undo || (a.field === "images" && !a.imageId)) throw new HttpError(400, "bad");
      if (a.undoneAt) return { undoneAt: a.undoneAt };
      const r = await applyToStore(ctx, { mode: "undo", entry: a });
      if ("failure" in r) return r;
      const entry: Applied = { ...a, id: `${a.id}~undo`, before: a.after, after: a.before, at, undo: true };
      await record(ctx.store, entry, a.id);
      return { product: r.product, entry };
    }

    const d = parseDraft(body);
    if (!d) throw new HttpError(400, "bad");
    const r = await applyToStore(ctx, { mode: "apply", draft: d });
    if ("failure" in r) return r;
    const stored = d.field === "images" ? undefined : readValue([r.product], d);
    const entry: Applied = { ...d, id: `${d.id}@${at}`, after: stored ?? d.after, at, name: r.product.name, ...(r.imageId ? { imageId: r.imageId } : {}) };
    await record(ctx.store, entry);
    return { product: r.product, entry };
  });
