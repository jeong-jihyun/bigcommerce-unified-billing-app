import { RULES, worstByProduct } from "./rules";
import type { Issue, Product, Severity } from "./types";

export type Status = Severity | "ok";
export const STATUSES: Status[] = ["high", "medium", "low", "ok"];
const RANK: Record<Status, number> = { high: 0, medium: 1, low: 2, ok: 3 };
const ruleOrder = (i: Issue) => RULES.findIndex((r) => r.id === i.rule);

/** 이름·SKU·옵션 SKU 검색. 띄어 쓴 낱말은 모두 들어 있어야 한다. */
export function matches(p: Product, q: string): boolean {
  const hay = [p.name, p.sku, ...p.variants.flatMap((v) => [v.label, v.sku])].join(" ").toLowerCase();
  return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
}

export type IssueQuery = { q: string; sev: string; rule: string; sort: string };
export function queryIssues(issues: Issue[], products: Product[], f: IssueQuery) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const base = issues.filter(
    (i) => (!f.rule || i.rule === f.rule) && matches(byId.get(i.productId)!, f.q),
  );
  const counts = { all: base.length, high: 0, medium: 0, low: 0 };
  for (const i of base) counts[i.severity]++;
  const name = (i: Issue) => byId.get(i.productId)!.name;
  const rows = base
    .filter((i) => !f.sev || i.severity === f.sev)
    .sort((a, b) =>
      f.sort === "name"
        ? name(a).localeCompare(name(b)) || ruleOrder(a) - ruleOrder(b)
        : RANK[a.severity] - RANK[b.severity] || ruleOrder(a) - ruleOrder(b) || name(a).localeCompare(name(b)),
    );
  return { rows, counts };
}

export type ProductQuery = { q: string; status: string; cat: string; sort: string };
export function queryProducts(products: Product[], issues: Issue[], f: ProductQuery) {
  const worst = worstByProduct(issues);
  const statusOf = (p: Product): Status => worst.get(p.id) ?? "ok";
  const base = products.filter((p) => (!f.cat || p.category === f.cat) && matches(p, f.q));
  const counts = { all: base.length, high: 0, medium: 0, low: 0, ok: 0 };
  for (const p of base) counts[statusOf(p)]++;
  const rows = base
    .filter((p) => !f.status || statusOf(p) === f.status)
    .sort((a, b) => {
      const byName = a.name.localeCompare(b.name);
      if (f.sort === "name") return byName;
      if (f.sort === "price") return b.price - a.price || byName;
      return RANK[statusOf(a)] - RANK[statusOf(b)] || byName;
    });
  return { rows, counts, statusOf };
}
