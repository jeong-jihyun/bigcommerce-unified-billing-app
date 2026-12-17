import type { Applied, Draft, Field } from "../changes";
import { RULES } from "../rules";

const FIELDS: Field[] = ["images", "description", "sku", "price", "weight", "meta_description"];
const VARIANT_FIELDS: Field[] = ["sku", "price", "weight"];
const id = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0;
const value = (v: unknown) => v === null || typeof v === "string" || (typeof v === "number" && Number.isFinite(v));
const time = (v: unknown): v is number => id(v) && v < 4e12;
const text = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max;

type Raw = Record<string, unknown>;
const NUMERIC = ["price", "weight"], TEXTUAL = ["description", "sku", "meta_description"];
/** 가격 자리에 글이 들어오는 것처럼 종류가 안 맞는 값을 막는다. */
const fits = (field: unknown, v: unknown) =>
  value(v) && !(NUMERIC.includes(field as string) && typeof v === "string") && !(TEXTUAL.includes(field as string) && typeof v === "number");
const common = (d: Raw) =>
  id(d.productId) && FIELDS.includes(d.field as Field) && RULES.some((r) => r.id === d.rule) && fits(d.field, d.before) && fits(d.field, d.after) &&
  (d.variantId === undefined || (id(d.variantId) && VARIANT_FIELDS.includes(d.field as Field)));

export function parseDraft(d: Raw | null): Draft | null {
  if (!d || !common(d) || d.after === null || !text(d.id, 120)) return null;
  const { id, productId, variantId, field, rule, before, after } = d as unknown as Draft;
  return { id, productId, variantId, field, rule, before, after };
}

/** 브라우저에만 남아 있던 기록을 서버로 옮길 때 쓴다. 아는 항목만 골라 담는다. */
export function parseEntry(d: Raw | null): Applied | null {
  if (!d || !common(d) || !text(d.id, 200) || !time(d.at)) return null;
  const a = d as unknown as Applied;
  return {
    id: a.id, productId: a.productId, variantId: a.variantId, field: a.field, rule: a.rule, before: a.before, after: a.after, at: a.at,
    ...(text(a.name, 500) ? { name: a.name } : {}), ...(id(a.imageId) ? { imageId: a.imageId } : {}),
    ...(a.undo === true ? { undo: true } : {}), ...(time(a.undoneAt) ? { undoneAt: a.undoneAt } : {}),
  };
}
