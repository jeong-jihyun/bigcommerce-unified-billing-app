import { isBlankHtml } from "./rules";
import type { Issue, Product, RuleId } from "./types";

export type Field = "images" | "description" | "sku" | "price" | "weight" | "meta_description";
export type Value = string | number | null;
export type Target = { productId: number; variantId?: number; field: Field };
export type Edit = Target & { value: Value };
export type Failure = { kind: "conflict"; current: Value } | { kind: "busy" } | { kind: "invalid"; error: InputError } | { kind: "gone" } | { kind: "rejected" } | { kind: "denied" };
/** 승인 전 수정안. before 는 수정안을 만들 때 본 값이다. */
export type Draft = Target & { id: string; rule: RuleId; before: Value; after: string | number; by?: string; failure?: Failure };
/** 반영한 기록. after 는 쇼핑몰에 실제로 저장된 값이다(저장하면서 모양이 바뀔 수 있다). */
export type Applied = Target & {
  id: string; rule: RuleId; before: Value; after: Value; at: number;
  name?: string; by?: string; imageId?: number; undo?: boolean; undoneAt?: number;
};

export type InputError =
  | "number" | "positive" | "decimals2" | "decimals4" | "tooBig"
  | "empty" | "skuTaken" | "tooLong" | "imageUrl" | "same";

export const targetId = (t: Target) => `${t.productId}:${t.variantId ?? 0}:${t.field}`;
export const targetOf = (i: Issue): Target => ({ productId: i.productId, variantId: i.variantId, field: i.field as Field });

export function readValue(products: Product[], t: Target): Value | undefined {
  const p = products.find((x) => x.id === t.productId);
  if (!p) return undefined;
  if (t.variantId !== undefined) {
    const v = p.variants.find((x) => x.id === t.variantId);
    return v && (t.field === "sku" || t.field === "price" || t.field === "weight") ? v[t.field] : undefined;
  }
  switch (t.field) {
    case "images": return p.imageCount;
    case "description": return p.description;
    case "meta_description": return p.metaDescription;
    default: return p[t.field];
  }
}

export function applyEdit(products: Product[], e: Edit): Product[] {
  return products.map((p) => {
    if (p.id !== e.productId) return p;
    if (e.variantId !== undefined) {
      return { ...p, variants: p.variants.map((v) => (v.id === e.variantId ? { ...v, [e.field]: e.value } : v)) };
    }
    if (e.field === "images") return { ...p, imageCount: typeof e.value === "number" ? e.value : p.imageCount + 1 };
    if (e.field === "meta_description") return { ...p, metaDescription: String(e.value) };
    return { ...p, [e.field]: e.value };
  });
}

const norm = (s: string) => s.trim().toLowerCase();
function skuTaken(products: Product[], t: Target, sku: string) {
  return products.some((p) =>
    (norm(p.sku) === norm(sku) && !(p.id === t.productId)) ||
    p.variants.some((v) => norm(v.sku) === norm(sku) && !(p.id === t.productId && v.id === t.variantId)) ||
    (p.id === t.productId && t.variantId !== undefined && norm(p.sku) === norm(sku)),
  );
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const toHtml = (text: string) =>
  text.trim().split(/\n{2,}/).map((x) => `<p>${escapeHtml(x.trim()).replace(/\n/g, "<br>")}</p>`).join("");
export const fromHtml = (html: string) =>
  html.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>\s*<p[^>]*>/gi, "\n\n").replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();

export type Parsed = { ok: true; value: string | number } | { ok: false; error: InputError };

/** 화면에서 받은 글자를 저장할 값으로 바꾼다. 반영 직전에도 같은 검사를 한 번 더 한다. */
export function parseInput(products: Product[], t: Target, raw: string): Parsed {
  const s = raw.trim();
  const bad = (error: InputError): Parsed => ({ ok: false, error });
  if (!s) return bad("empty");
  if (t.field === "price" || t.field === "weight") {
    if (!/^-?\d+(\.\d+)?$/.test(s)) return bad("number");
    const n = Number(s);
    if (n <= 0) return bad("positive");
    const places = s.split(".")[1]?.replace(/0+$/, "").length ?? 0;
    if (t.field === "price" && places > 2) return bad("decimals2");
    if (t.field === "weight" && places > 4) return bad("decimals4");
    return n > 9_999_999 ? bad("tooBig") : { ok: true, value: n };
  }
  if (t.field === "sku") {
    if (s.length > 255) return bad("tooLong");
    if (s === readValue(products, t)) return bad("same");
    return skuTaken(products, t, s) ? bad("skuTaken") : { ok: true, value: s };
  }
  if (t.field === "images") {
    try {
      const u = new URL(s);
      return u.protocol === "https:" && u.hostname.includes(".") ? { ok: true, value: u.href } : bad("imageUrl");
    } catch { return bad("imageUrl"); }
  }
  if (t.field === "meta_description") return s.length > 255 ? bad("tooLong") : { ok: true, value: s };
  return { ok: true, value: toHtml(s) };
}

export const rawOf = (field: Field, v: string | number) => (field === "description" ? fromHtml(String(v)) : String(v));

export type Suggestion = { value: string; basis: "median"; count: number } | { value: string; basis: "sku" | "description" };
/** 근거를 말할 수 있을 때만 제안한다. 가격·설명·이미지는 제안하지 않는다. */
export function suggest(products: Product[], t: Target, reserved: string[] = []): Suggestion | null {
  const p = products.find((x) => x.id === t.productId);
  if (!p) return null;
  if (t.field === "weight") {
    const ws = products
      .filter((x) => x.id !== p.id && x.category === p.category && x.type === "physical" && x.weight > 0)
      .map((x) => x.weight).sort((a, b) => a - b);
    if (ws.length < 3) return null;
    const mid = ws.length >> 1;
    const m = ws.length % 2 ? ws[mid] : (ws[mid - 1] + ws[mid]) / 2;
    return { value: String(Number(m.toFixed(2))), basis: "median", count: ws.length };
  }
  if (t.field === "sku") {
    const base = p.sku.trim();
    if (t.variantId === undefined || !base) return null;
    for (let n = 1; n < 1000; n++) {
      const s = `${base}-${n}`;
      if (!skuTaken(products, t, s) && !reserved.some((r) => norm(r) === norm(s))) return { value: s, basis: "sku" };
    }
    return null;
  }
  if (t.field === "meta_description" && !isBlankHtml(p.description)) {
    const text = fromHtml(p.description).replace(/\s+/g, " ");
    if (!text) return null;
    return { value: text.length <= 155 ? text : `${text.slice(0, 155).replace(/\s\S*$/, "")}…`, basis: "description" };
  }
  return null;
}

/** 최신 값을 다시 읽어, 수정안을 만들 때와 같을 때만 바꾼다. */
export function applyDraft(latest: Product[], d: Draft): { products: Product[] } | { failure: Failure } {
  const current = readValue(latest, d);
  if (current === undefined) return { failure: { kind: "gone" } };
  if (current !== d.before) return { failure: { kind: "conflict", current } };
  const check = parseInput(latest, d, rawOf(d.field, d.after));
  if (!check.ok) return { failure: { kind: "invalid", error: check.error } };
  return { products: applyEdit(latest, { productId: d.productId, variantId: d.variantId, field: d.field, value: d.after }) };
}

/** 되돌리기: 반영한 값이 지금도 그대로일 때만 예전 값으로 바꾼다. */
export function revert(latest: Product[], a: Applied): { products: Product[] } | { failure: Failure } {
  const current = readValue(latest, a);
  if (current === undefined) return { failure: { kind: "gone" } };
  const target = { productId: a.productId, variantId: a.variantId, field: a.field };
  if (a.field === "images") {
    const n = Number(current);
    return n > 0 ? { products: applyEdit(latest, { ...target, value: n - 1 }) } : { failure: { kind: "gone" } };
  }
  if (current !== a.after) return { failure: { kind: "conflict", current } };
  return { products: applyEdit(latest, { ...target, value: a.before }) };
}
