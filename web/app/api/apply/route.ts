import type { Applied, Draft, Field } from "@/lib/changes";
import { applyToStore, HttpError, type Job, requireStore, respond } from "@/lib/server/bc";

const FIELDS: Field[] = ["images", "description", "sku", "price", "weight", "meta_description"];
const VARIANT_FIELDS: Field[] = ["sku", "price", "weight"];
const id = (v: unknown) => typeof v === "number" && Number.isSafeInteger(v) && v > 0;
const value = (v: unknown) => typeof v === "string" || (typeof v === "number" && Number.isFinite(v));

type Body = Partial<Omit<Applied, "undo">> & { undo?: unknown };
function parse(d: Body | null): Job {
  const ok = d && id(d.productId) && FIELDS.includes(d.field!) && (d.after === null || value(d.after)) && (d.before === null || value(d.before)) &&
    (d.variantId === undefined || (id(d.variantId) && VARIANT_FIELDS.includes(d.field!)));
  if (!ok) throw new HttpError(400, "bad");
  if (d.undo !== true) {
    if (d.after === null) throw new HttpError(400, "bad");
    return { mode: "apply", draft: d as Draft };
  }
  // 되돌릴 값은 빈 값이나 0일 수 있다. 종류만 맞는지 본다.
  const numeric = d.field === "price" || d.field === "weight" || d.field === "images";
  const fits = d.before === null ? d.variantId !== undefined && numeric : typeof d.before === (numeric ? "number" : "string");
  if (!fits || (d.field === "images" && !id(d.imageId))) throw new HttpError(400, "bad");
  return { mode: "undo", entry: d as Applied };
}

export const POST = (req: Request) =>
  respond(async () => {
    const ctx = await requireStore(req);
    const text = await req.text();
    if (text.length > 200_000) throw new HttpError(413, "large");
    let body: Body | null = null;
    try { body = JSON.parse(text); } catch {}
    return applyToStore(ctx, parse(body));
  });
