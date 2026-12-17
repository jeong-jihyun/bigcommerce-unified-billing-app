import type { Field, Value } from "./changes";
import type { DICT, Lang } from "./i18n";
import { fromHtml } from "./changes";
import { isBlankHtml } from "./rules";
import type { Issue, Product } from "./types";

type T = (typeof DICT)[Lang];
// 예시 스토어는 달러와 kg을 쓴다. 실제 연결 후에는 스토어 설정 값을 쓴다.
export const money = (n: number, lang: Lang) =>
  new Intl.NumberFormat(lang === "ko" ? "ko-KR" : "en-US", { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" }).format(n);
export const weight = (n: number) => `${n} kg`;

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
    case "CAT-003": return prefix + i.value;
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
