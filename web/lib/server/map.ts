import type { Product, Variant } from "../types";

type Raw = Record<string, unknown>;
const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = (v: unknown) => (Array.isArray(v) ? (v as Raw[]) : []);

/** BigCommerce Catalog v3 상품 → 점검에 쓰는 모양 */
export function toProduct(p: Raw, categories: Map<number, string>): Product {
  const variants: Variant[] = arr(p.variants)
    .filter((v) => arr(v.option_values).length > 0) // 옵션 없는 기본 변형은 상품 자체와 같다
    .map((v) => ({
      id: num(v.id),
      label: arr(v.option_values).map((o) => str(o.label)).join(" / "),
      sku: str(v.sku),
      price: typeof v.price === "number" ? v.price : null,
      weight: typeof v.weight === "number" ? v.weight : null,
    }));
  const cat = (Array.isArray(p.categories) ? (p.categories as number[]) : []).map((id) => categories.get(id)).find(Boolean);
  return {
    id: num(p.id), name: str(p.name), type: p.type === "digital" ? "digital" : "physical", category: cat ?? "–",
    sku: str(p.sku), price: num(p.price), isPriceHidden: p.is_price_hidden === true, weight: num(p.weight),
    description: str(p.description), imageCount: arr(p.images).length, metaDescription: str(p.meta_description), variants,
  };
}
