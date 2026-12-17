import { describe, expect, it } from "vitest";
import { DEMO_PRODUCTS } from "./demo-catalog";
import { NO_POLICY, parsePatch, patchPolicy, readPolicy, severityOf } from "./policy";
import { groupByRule, runChecks } from "./rules";

const count = (p = NO_POLICY) => Object.fromEntries(groupByRule(runChecks(DEMO_PRODUCTS, p).issues).map((g) => [g.rule, g.productIds.length]));
describe("점검 기준", () => {
  it("끈 규칙은 나오지 않고, 다시 켜면 처음과 같다", () => {
    const off = patchPolicy(NO_POLICY, { kind: "rule", rule: "CAT-006", on: false });
    expect(count(off)["CAT-006"]).toBeUndefined();
    expect(count(off)["CAT-001"]).toBe(5);
    expect(patchPolicy(off, { kind: "rule", rule: "CAT-006", on: true })).toEqual(NO_POLICY);
  });
  it("중요도를 바꾸면 순서와 표시가 함께 바뀌고, 기본값으로 돌리면 지워진다", () => {
    const p = patchPolicy(NO_POLICY, { kind: "severity", rule: "CAT-006", severity: "high" });
    const g = groupByRule(runChecks(DEMO_PRODUCTS, p).issues);
    expect(g[0]).toMatchObject({ rule: "CAT-006", severity: "high" });
    expect(severityOf("CAT-006", p)).toBe("high");
    expect(patchPolicy(p, { kind: "severity", rule: "CAT-006", severity: "low" })).toEqual(NO_POLICY);
  });
  it("예외 상품은 그 문제만 빠진다", () => {
    const all = runChecks(DEMO_PRODUCTS).issues;
    const { productId, rule } = all[0];
    const skip = { productId, rule, name: "x" };
    const p = patchPolicy(NO_POLICY, { kind: "skip", skip, on: true });
    const left = runChecks(DEMO_PRODUCTS, p).issues;
    expect(left).toEqual(all.filter((i) => i.productId !== productId || i.rule !== rule));
    expect(patchPolicy(p, { kind: "skip", skip, on: true }).skips).toHaveLength(1);
    expect(patchPolicy(p, { kind: "skip", skip, on: false })).toEqual(NO_POLICY);
  });
  it("이상한 요청과 깨진 저장값을 거른다", () => {
    for (const x of [null, {}, { kind: "rule", rule: "Z", on: true }, { kind: "severity", rule: "CAT-001", severity: "huge" }, { kind: "skip", on: true, skip: { productId: -1, rule: "CAT-001", name: "a" } }]) expect(parsePatch(x)).toBeNull();
    expect(readPolicy(null)).toEqual(NO_POLICY);
    expect(readPolicy({ off: ["Z"], skips: 3 })).toEqual(NO_POLICY);
  });
});
