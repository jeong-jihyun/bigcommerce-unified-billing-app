import { RULES } from "./rules";
import type { RuleId, Severity } from "./types";

export type Skip = { productId: number; rule: RuleId; name: string };
/** 쇼핑몰마다 바꾼 점검 기준. 기본값과 다른 것만 담는다. */
export type Policy = { off: RuleId[]; severity: Partial<Record<RuleId, Severity>>; skips: Skip[] };
export type PolicyPatch =
  | { kind: "rule"; rule: RuleId; on: boolean }
  | { kind: "severity"; rule: RuleId; severity: Severity }
  | { kind: "skip"; skip: Skip; on: boolean };
export const NO_POLICY: Policy = { off: [], severity: {}, skips: [] };
const MAX_SKIPS = 2000;

const isRule = (v: unknown): v is RuleId => RULES.some((r) => r.id === v);
const isSeverity = (v: unknown): v is Severity => v === "high" || v === "medium" || v === "low";
const defaultOf = (id: RuleId) => RULES.find((r) => r.id === id)!.severity;
export const severityOf = (id: RuleId, p: Policy) => p.severity[id] ?? defaultOf(id);

export function parsePatch(v: unknown): PolicyPatch | null {
  const x = v as Record<string, unknown> | null;
  if (x?.kind === "rule" && isRule(x.rule) && typeof x.on === "boolean") return { kind: "rule", rule: x.rule, on: x.on };
  if (x?.kind === "severity" && isRule(x.rule) && isSeverity(x.severity)) return { kind: "severity", rule: x.rule, severity: x.severity };
  const s = x?.skip as Record<string, unknown> | undefined;
  if (x?.kind === "skip" && typeof x.on === "boolean" && s && isRule(s.rule) && Number.isSafeInteger(s.productId) && Number(s.productId) > 0 && typeof s.name === "string")
    return { kind: "skip", on: x.on, skip: { productId: Number(s.productId), rule: s.rule, name: s.name.slice(0, 300) } };
  return null;
}

export function patchPolicy(p: Policy, c: PolicyPatch): Policy {
  if (c.kind === "rule") return { ...p, off: c.on ? p.off.filter((r) => r !== c.rule) : [...new Set([...p.off, c.rule])] };
  if (c.kind === "severity") {
    const severity = { ...p.severity, [c.rule]: c.severity };
    if (c.severity === defaultOf(c.rule)) delete severity[c.rule];
    return { ...p, severity };
  }
  const rest = p.skips.filter((s) => s.productId !== c.skip.productId || s.rule !== c.skip.rule);
  return { ...p, skips: c.on ? [c.skip, ...rest].slice(0, MAX_SKIPS) : rest };
}

/** 저장된 값이 비었거나 모양이 달라도 화면이 멈추지 않게 한다. */
export function readPolicy(v: unknown): Policy {
  const x = (v ?? {}) as Partial<Policy>;
  return { off: Array.isArray(x.off) ? x.off.filter(isRule) : [], severity: x.severity && typeof x.severity === "object" ? x.severity : {}, skips: Array.isArray(x.skips) ? x.skips : [] };
}
