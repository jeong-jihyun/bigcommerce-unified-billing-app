import { describe, expect, it } from "vitest";
import { applyDraft, applyEdit, type Draft, fromHtml, parseInput, readValue, suggest, type Target, targetOf, toHtml } from "./changes";
import { DEMO_PRODUCTS as P } from "./demo-catalog";
import { runChecks } from "./rules";

const w = (id: number): Target => ({ productId: id, field: "weight" });
const draft = (t: Target, after: string | number): Draft => ({ ...t, id: "x", rule: "CAT-005", before: readValue(P, t)!, after });

describe("입력 검사", () => {
  it.each([["", "empty"], ["abc", "number"], ["0,4", "number"], ["0", "positive"], ["-1", "positive"], ["1.23456", "decimals4"], ["99999999", "tooBig"]])(
    "무게 %s → %s", (raw, error) => expect(parseInput(P, w(105), raw)).toEqual({ ok: false, error }));
  it("가격은 소수 둘째 자리까지", () => {
    const t: Target = { productId: 110, field: "price" };
    expect(parseInput(P, t, "89.999")).toEqual({ ok: false, error: "decimals2" });
    expect(parseInput(P, t, "89.90")).toEqual({ ok: true, value: 89.9 });
  });
  it("SKU: 다른 상품·옵션이 쓰면 막고, 그대로면 알린다", () => {
    const t: Target = { productId: 111, field: "sku" };
    expect(parseInput(P, t, "bag-1001-nv")).toEqual({ ok: false, error: "skuTaken" });
    expect(parseInput(P, t, "KIT-1007")).toEqual({ ok: false, error: "same" });
    expect(parseInput(P, t, " KIT-1011 ")).toEqual({ ok: true, value: "KIT-1011" });
  });
  it("이미지는 https 주소만", () => {
    const t: Target = { productId: 103, field: "images" };
    for (const raw of ["http://a.com/x.png", "javascript:alert(1)", "x.png"]) expect(parseInput(P, t, raw).ok).toBe(false);
    expect(parseInput(P, t, "https://cdn.example.com/a.png").ok).toBe(true);
  });
  it("설명은 태그를 글자로 바꿔 저장하고 되돌리면 같다", () => {
    const raw = 'A <script>alert(1)</script> & "b"\nline\n\nnext';
    expect(toHtml(raw)).not.toContain("<script>");
    expect(fromHtml(toHtml(raw))).toBe(raw);
  });
});

describe("제안값", () => {
  it("무게는 같은 분류의 중앙값", () => expect(suggest(P, w(105))).toEqual({ value: "0.5", basis: "median", count: 5 }));
  it("근거 상품이 3개 미만이면 제안하지 않는다", () => expect(suggest(P.filter((p) => p.id <= 105 && p.id >= 103), w(105))).toBeNull());
  it("SKU는 쓰이지 않은 번호를 붙이고, 대기 중인 수정안과도 겹치지 않는다", () => {
    const t: Target = { productId: 111, field: "sku" };
    expect(suggest(P, t)?.value).toBe("KIT-1007-2");
    expect(suggest(P, t, ["kit-1007-2"])?.value).toBe("KIT-1007-3");
  });
  it("가격은 제안하지 않는다", () => expect(suggest(P, { productId: 110, field: "price" })).toBeNull());
});

describe("반영", () => {
  it("값이 그대로면 바꾸고 문제가 사라진다", () => {
    const r = applyDraft(P, draft(w(105), 0.1));
    expect("products" in r && runChecks(r.products).issues.some((i) => i.productId === 105)).toBe(false);
  });
  it("그사이 값이 바뀌었으면 덮어쓰지 않는다", () => {
    const changed = applyEdit(P, { ...w(105), value: 2 });
    expect(applyDraft(changed, draft(w(105), 0.1))).toEqual({ failure: { kind: "conflict", current: 2 } });
  });
  it("같은 SKU 수정안 두 개면 뒤의 것은 멈춘다", () => {
    const a = applyDraft(P, draft({ productId: 111, field: "sku" }, "NEW-1"));
    expect(applyDraft((a as { products: typeof P }).products, draft({ productId: 107, field: "sku" }, "NEW-1")))
      .toEqual({ failure: { kind: "invalid", error: "skuTaken" } });
  });
  it("모든 문제를 고치면 남는 문제가 없다", () => {
    let now = P;
    for (const i of runChecks(P).issues) {
      const t = targetOf(i);
      const raw = { images: "https://a.example.com/1.png", description: "Good", sku: `NEW-${i.productId}`, price: "10", weight: "1", meta_description: "Meta" }[t.field];
      const before = readValue(now, t)!;
      const parsed = parseInput(now, t, raw);
      if (!parsed.ok) throw new Error(`${i.productId} ${t.field} ${parsed.error}`);
      const r = applyDraft(now, { ...t, id: "x", rule: i.rule, before, after: parsed.value });
      if (!("products" in r)) throw new Error("not applied");
      now = r.products;
    }
    expect(runChecks(now).issues).toEqual([]);
  });
});
