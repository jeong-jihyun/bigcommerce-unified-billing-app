import { describe, expect, it } from "vitest";
import { decode, type Head, importCsv, parseCsv, toCsv } from "./csv";
import { DEMO_PRODUCTS as P } from "./demo-catalog";
import { runChecks } from "./rules";

const head: Head = { name: "상품", optionName: "옵션", issue: "문제", now: "현재 값", next: "새 값", product: "상품 번호", option: "옵션 번호", field: "항목" };
const { issues } = runChecks(P);
const csv = toCsv(issues, P, head, { issue: (i) => i.rule, now: () => "=1+1" });
const run = (t: string) => { const r = importCsv(t, [head], P, issues, []); if ("error" in r) throw new Error(r.error); return r; };
/** 내려받은 표에서 조건에 맞는 줄의 '새 값'을 채운다 */
const fill = (pick: (r: string[]) => string) => parseCsv(csv).map((r, n) => (n ? r.map((c, k) => (k === 4 ? pick(r) : c)) : r).map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\r\n");

describe("CSV", () => {
  it("내려받은 그대로 올리면 바뀌는 것이 없다", () => expect(run(csv)).toEqual({ next: [], blank: issues.length, skipped: [] }));
  it("수식으로 실행될 글은 막아서 내보낸다", () => { expect(csv).toContain(",'=1+1,"); expect(csv.startsWith("\uFEFF")).toBe(true); });
  it("따옴표, 쉼표, 줄바꿈, 탭·세미콜론 구분을 읽는다", () => {
    expect(parseCsv('a,b\r\n"1, ""x""\ny",2\n\n')).toEqual([["a", "b"], ['1, "x"\ny', "2"]]);
    expect(parseCsv("a;b\n1,5;2")).toEqual([["a", "b"], ["1,5", "2"]]);
    expect(parseCsv("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("채운 줄만 수정안이 되고, 틀린 값은 줄 번호와 이유를 알린다", () => {
    const r = run(fill((x) => (x[7] === "weight" ? (x[5] === "105" ? "0.5" : "abc") : "")));
    expect(r.next).toHaveLength(1);
    expect(r.next[0]).toMatchObject({ id: "105:0:weight", after: 0.5, rule: "CAT-005" });
    expect(r.skipped.length).toBe(issues.filter((i) => i.field === "weight").length - 1);
    expect(r.skipped[0]).toMatchObject({ reason: "number" });
  });
  it("새 SKU끼리 겹치면 하나만 받는다", () => {
    const r = run(fill((x) => (x[7] === "sku" ? "NEW-1" : "")));
    expect([r.next.length, r.skipped.every((s) => s.reason === "skuTaken")]).toEqual([1, true]);
  });
  it("없는 상품, 문제가 아닌 항목, 같은 줄 두 번은 받지 않는다", () => {
    const top = Object.values(head).join(",");
    const r = run([top, ",,,,5,999999,,weight", ",,,,5,101,,price", ",,,,0.4,105,,weight", ",,,,0.6,105,,weight"].join("\n"));
    expect(r.skipped.map((s) => [s.line, s.reason])).toEqual([[2, "unknown"], [3, "notIssue"], [5, "twice"]]);
    expect(r.next).toHaveLength(1);
  });
  it("다른 표는 거절한다", () => expect(importCsv("a,b\n1,2", [head], P, issues, [])).toEqual({ error: "head" }));
  it("한국어 엑셀의 옛 저장 방식도 읽는다", () => {
    expect(decode(new Uint8Array([0xbb, 0xf3, 0xc7, 0xb0]).buffer)).toEqual({ text: "상품", legacy: true });
    expect(decode(new TextEncoder().encode("상품").buffer as ArrayBuffer)).toEqual({ text: "상품", legacy: false });
  });
});
