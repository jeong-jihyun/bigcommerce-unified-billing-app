import { type Draft, type InputError, parseInput, readValue, type Target, targetId, targetOf } from "./changes";
import type { Issue, Product, RuleId } from "./types";

export type Item = { rule: RuleId; target: Target };
export const itemsOf = (issues: Issue[]): Item[] => issues.map((i) => ({ rule: i.rule, target: targetOf(i) }));
const norm = (s: string) => s.trim().toLowerCase();

/** 넣은 값을 검사해 수정안으로 만든다. 한꺼번에 넣을 때 새 SKU끼리 겹치는 것도 막는다. */
export function planDrafts(products: Product[], rows: (Item & { raw: string })[], waiting: Draft[]) {
  const ids = new Set(rows.map((r) => targetId(r.target)));
  const used = new Set(waiting.filter((d) => d.field === "sku" && !ids.has(d.id)).map((d) => norm(String(d.after))));
  const wrong: Record<string, InputError> = {};
  const next: Draft[] = [];
  for (const { rule, target, raw } of rows) {
    if (!raw.trim()) continue;
    const id = targetId(target), parsed = parseInput(products, target, raw);
    if (!parsed.ok) { wrong[id] = parsed.error; continue; }
    if (target.field === "sku") {
      const s = norm(String(parsed.value));
      if (used.has(s)) { wrong[id] = "skuTaken"; continue; }
      used.add(s);
    }
    next.push({ ...target, id, rule, before: readValue(products, target)!, after: parsed.value });
  }
  return { next, wrong };
}
