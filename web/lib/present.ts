import type { Field, Value } from "./changes";
import type { DICT, Lang } from "./i18n";
import { fromHtml } from "./changes";
import { isBlankHtml } from "./rules";
import type { Issue, Product } from "./types";

type T = (typeof DICT)[Lang];
// 예시는 달러와 kg. 쇼핑몰이 연결되면 그 쇼핑몰의 설정으로 바뀐다.
const units = { currency: "USD", weight: "kg" };
const WEIGHT: Record<string, string> = { lbs: "lb", ounces: "oz", kgs: "kg", grams: "g", tonnes: "t" };
export function setUnits(currency: string, weightUnit: string) {
  units.currency = /^[A-Z]{3}$/.test(currency) ? currency : "USD";
  units.weight = WEIGHT[weightUnit.toLowerCase()] ?? (weightUnit || "kg");
}
export const unitOf = (f: Field) => (f === "price" ? ` (${units.currency})` : f === "weight" ? ` (${units.weight})` : "");
export const money = (n: number, lang: Lang) =>
  // 엔처럼 소수가 없는 통화라도 실제 값에 소수가 있으면 숨기지 않는다.
  new Intl.NumberFormat(lang === "ko" ? "ko-KR" : "en-US", { style: "currency", currency: units.currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 4 }).format(n);
export const weight = (n: number) => `${n} ${units.weight}`;

export function textValue(html: string, t: T) {
  if (!isBlankHtml(html)) return fromHtml(html);
  return html === "" ? t.l.empty : t.l.blank;
}

export function issueValue(i: Issue, p: Product, t: T, lang: Lang): string {
  const v = p.variants.find((x) => x.id === i.variantId);
  const prefix = v ? `${t.l.optionOf(v.label)}: ` : "";
  switch (i.rule) {
    case "CAT-001": return t.l.images(p.imageCount);
    case "CAT-002": return textValue(p.description, t);
    case "CAT-003": return prefix + t.l.empty;
    case "CAT-004": return prefix + money(v?.price ?? p.price, lang);
    case "CAT-005": return prefix + weight(v?.weight ?? p.weight);
    case "CAT-006": return t.l.empty;
  }
}

export function fieldValue(field: Field, v: Value, t: T, lang: Lang): string {
  if (v === null) return t.l.inherits;
  switch (field) {
    case "images": return typeof v === "number" ? t.l.images(v) : v;
    case "price": return money(Number(v), lang);
    case "weight": return weight(Number(v));
    case "description": return textValue(String(v), t);
    default: return String(v).trim() || t.l.empty;
  }
}
