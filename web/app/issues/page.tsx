"use client";

import { ChevronRight, ListChecks } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useApp } from "@/components/app-provider";
import { IssuePanel } from "@/components/issue-panel";
import { Chips, More, NoMatch, SearchBox, Select, StatusTag, useListParams, Waiting } from "@/components/list-kit";
import { issueValue } from "@/lib/present";
import { queryIssues } from "@/lib/query";
import { RULES } from "@/lib/rules";
import type { Issue } from "@/lib/types";

export default function IssuesPage() {
  const { t, lang, products, scan, policy } = useApp();
  const f = useListParams();
  const [open, setOpen] = useState<Issue | null>(null);
  const issues = scan.result?.issues;
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const sev = f.get("sev"), rule = f.get("rule"), sort = f.get("sort");
  const view = useMemo(() => issues && queryIssues(issues, products, { q: f.q, sev, rule, sort }), [issues, products, f.q, sev, rule, sort]);

  return (
    <>
      <div className="page-head">
        <h1>{t.nav.issues}</h1>
        {issues && <p>{issues.length ? t.l.issuesIntro(issues.length, new Set(issues.map((i) => i.productId)).size) : t.l.noIssues}</p>}
      </div>
      {!!issues?.length && <Link href={rule ? `/bulk?rule=${rule}` : "/bulk"} className="btn primary to-bulk"><ListChecks size={20} aria-hidden="true" />{t.b.open}</Link>}
      {!view ? <Waiting /> : (
        <section className="card list-card">
          <div className="filters">
            <SearchBox label={t.l.searchIssues} value={f.rawQ} onChange={f.setQ} />
            <Select label={t.l.rule} value={rule} onChange={(v) => f.set({ rule: v })} options={[["", t.l.allRules], ...RULES.filter((r) => !policy.off.includes(r.id)).map((r): [string, string] => [r.id, t.rules[r.id].title])]} />
            <Select label={t.l.sort} value={sort} onChange={(v) => f.set({ sort: v })} options={[["", t.l.sortSev], ["name", t.l.sortName]]} />
            <Chips label={t.l.filterSev} value={sev} onChange={(v) => f.set({ sev: v })} options={[
              { key: "", text: t.l.all, count: view.counts.all },
              ...(["high", "medium", "low"] as const).map((s) => ({ key: s, text: t.severity[s], count: view.counts[s] })),
            ]} />
          </div>
          {view.rows.length === 0 ? <NoMatch onClear={f.clear} /> : (
            <>
              <div className="row head issue-row" aria-hidden="true"><span>{t.l.severity}</span><span>{t.l.product}</span><span>{t.l.issue}</span><span>{t.l.value}</span><span /></div>
              <ul className="rows-list">
                {view.rows.slice(0, f.shown).map((i) => {
                  const p = byId.get(i.productId)!;
                  return (
                    <li key={`${i.rule}-${i.productId}-${i.variantId ?? 0}`}>
                      <button type="button" className="row issue-row" onClick={() => setOpen(i)}>
                        <StatusTag status={i.severity} />
                        <span className="c-main"><b>{p.name}</b><small>{p.sku}</small></span>
                        <span className="c-issue">{t.rules[i.rule].title}</span>
                        <span className="c-value">{issueValue(i, p, t, lang)}</span>
                        <ChevronRight size={20} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <More total={view.rows.length} shown={f.shown} set={f.set} />
            </>
          )}
        </section>
      )}
      <IssuePanel issue={open} onClose={() => setOpen(null)} />
    </>
  );
}
