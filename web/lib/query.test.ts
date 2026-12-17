import { describe, expect, it } from "vitest";
import { DEMO_PRODUCTS } from "./demo-catalog";
import { queryIssues, queryProducts } from "./query";
import { runChecks } from "./rules";

const { issues } = runChecks(DEMO_PRODUCTS);
const qi = (f = {}) => queryIssues(issues, DEMO_PRODUCTS, { q: "", sev: "", rule: "", sort: "", ...f });
const qp = (f = {}) => queryProducts(DEMO_PRODUCTS, issues, { q: "", status: "", cat: "", sort: "", ...f });

describe("점검 결과 조회", () => {
  it("심각도별 수의 합은 전체와 같다", () => {
    const { counts } = qi();
    expect(counts).toEqual({ all: 29, high: 12, medium: 11, low: 6 });
  });
  it("심각도를 골라도 다른 단추의 수는 그대로다", () => {
    const r = qi({ sev: "low" });
    expect(r.rows).toHaveLength(6);
    expect(r.counts.all).toBe(29);
  });
  it("규칙과 검색을 함께 건다", () => {
    expect(qi({ rule: "CAT-003" }).rows).toHaveLength(4);
    expect(qi({ rule: "CAT-003", q: "kit-1007" }).rows).toHaveLength(2);
  });
  it("기본 정렬은 높음이 먼저", () => expect(qi().rows.at(0)!.severity).toBe("high"));
});

describe("상품 조회", () => {
  it("개요와 같은 숫자", () => expect(qp().counts).toEqual({ all: 40, high: 12, medium: 11, low: 5, ok: 12 }));
  it("옵션 SKU로도 찾고 대소문자를 가리지 않는다", () =>
    expect(qp({ q: "bag-1001-nv" }).rows.map((p) => p.name)).toEqual(["Everyday Canvas Tote"]));
  it("낱말 순서가 달라도 찾는다", () => expect(qp({ q: "mug ceramic" }).rows).toHaveLength(1));
  it("가격순은 비싼 것부터", () => expect(qp({ sort: "price" }).rows[0].name).toBe("Wool Throw Blanket"));
});
