import type { Draft, Field } from "@/lib/changes";
import { applyToStore, HttpError, requireStore, respond } from "@/lib/server/bc";

const FIELDS: Field[] = ["images", "description", "sku", "price", "weight", "meta_description"];
const VARIANT_FIELDS: Field[] = ["sku", "price", "weight"];
const id = (v: unknown) => typeof v === "number" && Number.isSafeInteger(v) && v > 0;
const value = (v: unknown) => typeof v === "string" || (typeof v === "number" && Number.isFinite(v));

function parse(d: Partial<Draft> | null): Draft {
  const ok = d && id(d.productId) && FIELDS.includes(d.field!) && value(d.after) && (d.before === null || value(d.before)) &&
    (d.variantId === undefined || (id(d.variantId) && VARIANT_FIELDS.includes(d.field!)));
  if (!ok) throw new HttpError(400, "bad");
  return d as Draft;
}

export const POST = (req: Request) =>
  respond(async () => {
    const ctx = await requireStore(req);
    const text = await req.text();
    if (text.length > 200_000) throw new HttpError(413, "large");
    let body: Partial<Draft> | null = null;
    try { body = JSON.parse(text); } catch {}
    return applyToStore(ctx, parse(body));
  });
