import { planDrafts } from "./bulk";
import { type Draft, type Field, type InputError, targetId, targetOf } from "./changes";
import type { Issue, Product } from "./types";

export const CSV_MAX_BYTES = 2_000_000;
export const CSV_MAX_ROWS = 500;

/** 엑셀이 = + - @ 로 시작하는 글을 수식으로 실행하지 않게 앞에 ' 를 붙인다. */
const cell = (v: string) => {
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const plain = (v: string) => v.replace(/^'(?=[=+\-@\t\r])/, "").trim();

/** 올릴 때는 순서가 아니라 제목으로 찾는다. 두 언어의 제목을 모두 알아본다. */
export type Column = "product" | "option" | "field" | "name" | "optionName" | "issue" | "now" | "next";
export type Head = Record<Column, string>;
const ORDER: Column[] = ["name", "optionName", "issue", "now", "next", "product", "option", "field"];

export function toCsv(issues: Issue[], products: Product[], head: Head, text: { issue: (i: Issue) => string; now: (i: Issue, p: Product) => string }): string {
  const byId = new Map(products.map((p) => [p.id, p]));
  const rows = issues.flatMap((i) => {
    const p = byId.get(i.productId);
    if (!p) return [];
    const v = p.variants.find((x) => x.id === i.variantId);
    const r: Record<Column, string> = { name: p.name, optionName: v?.label ?? "", issue: text.issue(i), now: text.now(i, p), next: "", product: String(p.id), option: i.variantId ? String(i.variantId) : "", field: i.field };
    return [ORDER.map((c) => cell(r[c])).join(",")];
  });
  return `\uFEFF${[ORDER.map((c) => cell(head[c])).join(","), ...rows].join("\r\n")}\r\n`; // 앞의 표시가 있어야 엑셀이 한글을 바로 읽는다
}

/** 엑셀은 저장 방법에 따라 글자 방식이 다르다. 알아볼 수 있는 것부터 차례로 읽는다. */
export function decode(buf: ArrayBuffer): { text: string; legacy: boolean } {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return { text: new TextDecoder("utf-16le").decode(buf), legacy: false };
  try { return { text: new TextDecoder("utf-8", { fatal: true }).decode(buf), legacy: false }; }
  catch { return { text: new TextDecoder("euc-kr").decode(buf), legacy: true }; }
}

export function parseCsv(input: string): string[][] {
  const s = input.replace(/^\uFEFF/, "");
  const first = s.slice(0, s.search(/[\r\n]|$/));
  const sep = ["\t", ";", ","].reduce((a, c) => (first.split(c).length > first.split(a).length ? c : a), ",");
  const rows: string[][] = [];
  let row: string[] = [], cur = "", quoted = false;
  const endRow = () => { row.push(cur); if (row.some((x) => x.trim())) rows.push(row); row = []; cur = ""; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') cur += c;
      else if (s[i + 1] === '"') { cur += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && cur === "") quoted = true;
    else if (c === sep) { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && s[i + 1] === "\n") i++; endRow(); }
    else cur += c;
  }
  endRow();
  return rows;
}

export type SkipReason = InputError | "unknown" | "notIssue" | "twice";
export type Imported = { error: "head" | "many" } | { next: Draft[]; blank: number; skipped: { line: number; name: string; reason: SkipReason }[] };

/** 지금 문제로 나온 항목만 받는다. 표를 잘못 고쳐 다른 상품의 값이 바뀌는 일을 막는다. */
export function importCsv(text: string, heads: Head[], products: Product[], issues: Issue[], waiting: Draft[]): Imported {
  const [top, ...rows] = parseCsv(text);
  const at = (c: Column) => (top ?? []).findIndex((h) => heads.some((x) => x[c] === h.trim()));
  const col = { product: at("product"), option: at("option"), field: at("field"), next: at("next"), name: at("name") };
  if (col.product < 0 || col.option < 0 || col.field < 0 || col.next < 0) return { error: "head" };
  const open = new Map(issues.map((i) => [targetId(targetOf(i)), i]));
  const names = new Map(products.map((p) => [p.id, p.name]));
  const skipped: { line: number; name: string; reason: SkipReason }[] = [];
  const take = new Map<string, { line: number; name: string; item: Parameters<typeof planDrafts>[1][number] }>();
  let blank = 0;
  rows.forEach((r, n) => {
    const raw = plain(r[col.next] ?? "");
    if (!raw) { blank++; return; }
    const productId = Number(r[col.product]), option = (r[col.option] ?? "").trim();
    const line = n + 2, name = names.get(productId) ?? plain(r[col.name] ?? "");
    const skip = (reason: SkipReason) => skipped.push({ line, name, reason });
    if (!names.has(productId)) return skip("unknown");
    const target = { productId, ...(option ? { variantId: Number(option) } : {}), field: (r[col.field] ?? "").trim() as Field };
    const id = targetId(target), issue = open.get(id);
    if (!issue) return skip("notIssue");
    if (take.has(id)) return skip("twice");
    take.set(id, { line, name, item: { rule: issue.rule, target: targetOf(issue), raw } });
  });
  if (take.size > CSV_MAX_ROWS) return { error: "many" };
  const { next, wrong } = planDrafts(products, [...take.values()].map((x) => x.item), waiting);
  for (const [id, reason] of Object.entries(wrong)) { const x = take.get(id)!; skipped.push({ line: x.line, name: x.name, reason }); }
  return { next, blank, skipped: skipped.sort((a, b) => a.line - b.line) };
}
