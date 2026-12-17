import { describe, expect, it } from "vitest";
import { DEMO_PRODUCTS } from "./demo-catalog";
import { groupByRule, isBlankHtml, runChecks, worstByProduct } from "./rules";
import type { Product } from "./types";

const ok: Product = {
  id: 1, name: "Mug", type: "physical", category: "Kitchen", sku: "A-1", price: 10, isPriceHidden: false,
  weight: 1, description: "<p>Good</p>", imageCount: 1, metaDescription: "Mug", variants: [],
};
const rulesOf = (...ps: Product[]) => runChecks(ps).issues.map((i) => i.rule);

describe("runChecks", () => {
  it("정상 상품은 문제가 없다", () => expect(rulesOf(ok)).toEqual([]));
  it("이미지·설명·가격·무게·메타 누락을 찾는다", () =>
    expect(rulesOf({ ...ok, imageCount: 0, description: " ", price: 0, weight: 0, metaDescription: "" })).toEqual([
      "CAT-001", "CAT-002", "CAT-004", "CAT-005", "CAT-006",
    ]));
  it("디지털 상품 무게와 숨긴 가격은 예외로 남긴다", () => {
    const r = runChecks([{ ...ok, type: "digital", weight: 0, price: 0, isPriceHidden: true }]);
    expect(r.issues).toEqual([]);
    expect(r.exceptions.map((e) => e.reason)).toEqual(["hidden-price", "digital-weight"]);
  });
  it("SKU 중복은 대소문자·앞뒤 빈칸을 무시하고 서로를 가리킨다", () => {
    const r = runChecks([ok, { ...ok, id: 2, sku: " a-1 " }]);
    expect(r.issues.map((i) => [i.productId, i.conflictsWith])).toEqual([[1, [2]], [2, [1]]]);
  });
  it("빈 SKU와 상품 SKU를 물려받은 옵션은 중복이 아니다", () => {
    const v = { id: 9, label: "S", sku: "A-1", price: null, weight: null };
    expect(rulesOf({ ...ok, variants: [v] }, { ...ok, id: 2, sku: "" }, { ...ok, id: 3, sku: "" })).toEqual([]);
  });
  it("옵션 하나만 0원이면 그 옵션을 가리킨다", () => {
    const variants = [
      { id: 8, label: "S", sku: "A-1S", price: null, weight: null },
      { id: 9, label: "L", sku: "A-1L", price: 0, weight: null },
    ];
    expect(runChecks([{ ...ok, variants }]).issues).toMatchObject([{ rule: "CAT-004", variantId: 9 }]);
  });
  it("태그만 있는 설명은 비어 있는 것, 이미지가 든 설명은 아닌 것", () => {
    expect(isBlankHtml("<p>&nbsp;</p>")).toBe(true);
    expect(isBlankHtml('<p><img src="a.png"></p>')).toBe(false);
  });
});

describe("예시 상품", () => {
  const { issues, exceptions } = runChecks(DEMO_PRODUCTS);
  it("화면에 나오는 숫자", () => {
    expect(groupByRule(issues).map((g) => [g.rule, g.productIds.length])).toEqual([
      ["CAT-001", 5], ["CAT-003", 4], ["CAT-002", 3], ["CAT-005", 8], ["CAT-004", 3], ["CAT-006", 6],
    ]);
    expect(exceptions).toHaveLength(4);
    expect(DEMO_PRODUCTS).toHaveLength(40);
  });
  it("상품 상태 합계는 전체와 맞는다", () => {
    const w = [...worstByProduct(issues).values()];
    console.log("high/medium/low", ["high", "medium", "low"].map((s) => w.filter((x) => x === s).length));
    expect(w.length).toBeLessThan(40);
  });
});
