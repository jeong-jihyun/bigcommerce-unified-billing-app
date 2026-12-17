import type { DICT, Lang } from "./i18n";
import { isBlankHtml } from "./rules";
import type { Issue, Product } from "./types";

type T = (typeof DICT)[Lang];
// 예시 스토어는 달러와 kg을 쓴다. 실제 연결 후에는 스토어 설정 값을 쓴다.
export const money = (n: number, lang: Lang) =>
  new Intl.NumberFormat(lang === "ko" ? "ko-KR" : "en-US", { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" }).format(n);
export const weight = (n: number) => `${n} kg`;
export const plainText = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim();

export function textValue(html: string, t: T) {
  if (!isBlankHtml(html)) return plainText(html);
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
