import { NO_POLICY, type Policy, severityOf } from "./policy";
import type { Issue, Product, RuleException, RuleId, ScanResult, Severity } from "./types";

export const RULES: { id: RuleId; severity: Severity; field: string }[] = [
  { id: "CAT-001", severity: "high", field: "images" },
  { id: "CAT-002", severity: "high", field: "description" },
  { id: "CAT-003", severity: "medium", field: "sku" },
  { id: "CAT-004", severity: "medium", field: "price" },
  { id: "CAT-005", severity: "medium", field: "weight" },
  { id: "CAT-006", severity: "low", field: "meta_description" },
];

const RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

/** 설명은 HTML로 오므로 태그와 빈칸만 남은 값도 비어 있는 것으로 본다. */
export function isBlankHtml(html: string): boolean {
  if (/<(img|video|iframe)\b/i.test(html)) return false;
  return html.replace(/<[^>]*>/g, "").replace(/&nbsp;|\s/g, "") === "";
}

export function runChecks(products: Product[], policy: Policy = NO_POLICY): ScanResult {
  const issues: Issue[] = [];
  const exceptions: RuleException[] = [];
  const skip = new Set(policy.skips.map((s) => `${s.productId}:${s.rule}`));
  const push = (rule: RuleId, p: Product, value: string, extra: Partial<Issue> = {}) => {
    if (policy.off.includes(rule) || skip.has(`${p.id}:${rule}`)) return;
    issues.push({
      rule,
      severity: severityOf(rule, policy),
      productId: p.id,
      field: RULES.find((r) => r.id === rule)!.field,
      value,
      ...extra,
    });
  };

  for (const p of products) {
    if (p.imageCount === 0) push("CAT-001", p, "0");
    if (isBlankHtml(p.description)) push("CAT-002", p, p.description);

    // BigCommerce가 중복 SKU는 저장을 막으므로 비어 있는지만 본다. 옵션이 있으면 실제로 팔리는 옵션마다 본다.
    if (p.variants.length) {
      for (const v of p.variants) if (!v.sku.trim()) push("CAT-003", p, v.sku, { variantId: v.id });
    } else if (!p.sku.trim()) push("CAT-003", p, p.sku);

    const zeroPrice = p.variants.length
      ? p.variants.filter((v) => (v.price ?? p.price) <= 0)
      : [];
    if (p.price <= 0 || zeroPrice.length) {
      if (p.isPriceHidden) exceptions.push({ productId: p.id, reason: "hidden-price" });
      else if (p.price <= 0) push("CAT-004", p, String(p.price));
      else for (const v of zeroPrice) push("CAT-004", p, String(v.price), { variantId: v.id });
    }

    if (p.type === "digital") {
      if (p.weight <= 0) exceptions.push({ productId: p.id, reason: "digital-weight" });
    } else if (p.variants.length) {
      const missing = p.variants.filter((v) => (v.weight ?? p.weight) <= 0);
      if (missing.length === p.variants.length) push("CAT-005", p, String(p.weight));
      else for (const v of missing) push("CAT-005", p, String(v.weight), { variantId: v.id });
    } else if (p.weight <= 0) push("CAT-005", p, String(p.weight));

    if (p.metaDescription.trim() === "") push("CAT-006", p, p.metaDescription);
  }

  issues.sort((a, b) => RANK[a.severity] - RANK[b.severity]); // 상품 하나의 문제도 심각한 것부터
  return { issues, exceptions };
}

export type RuleGroup = { rule: RuleId; severity: Severity; productIds: number[]; issues: Issue[] };

/** 운영 우선순위: 심각도 → 영향 상품 수 → 규칙 번호 */
export function groupByRule(issues: Issue[]): RuleGroup[] {
  return RULES.map(({ id, severity: normal }) => {
    const mine = issues.filter((i) => i.rule === id);
    return { rule: id, severity: mine[0]?.severity ?? normal, issues: mine, productIds: [...new Set(mine.map((i) => i.productId))] };
  })
    .filter((g) => g.productIds.length > 0)
    .sort(
      (a, b) =>
        RANK[a.severity] - RANK[b.severity] ||
        b.productIds.length - a.productIds.length ||
        a.rule.localeCompare(b.rule),
    );
}

/** 상품마다 가장 심각한 상태 하나 */
export function worstByProduct(issues: Issue[]): Map<number, Severity> {
  const worst = new Map<number, Severity>();
  for (const i of issues) {
    const now = worst.get(i.productId);
    if (!now || RANK[i.severity] < RANK[now]) worst.set(i.productId, i.severity);
  }
  return worst;
}
