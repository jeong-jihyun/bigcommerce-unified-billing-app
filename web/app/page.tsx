"use client";

import { ChevronDown, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useApp } from "@/components/app-provider";
import { ProductRows } from "@/components/product-rows";
import { queryProducts, STATUSES } from "@/lib/query";
import { groupByRule, worstByProduct } from "@/lib/rules";
import type { Issue } from "@/lib/types";

export default function Overview() {
  const { t, lang, products, scan, jobs, checkNow } = useApp();
  const result = scan.result;
  const worst = useMemo(() => (result ? worstByProduct(result.issues) : null), [result]);
  const groups = useMemo(() => (result ? groupByRule(result.issues) : []), [result]);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const time = (at: number) =>
    new Intl.DateTimeFormat(lang, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(at);
  const stateOf = (id: number) => worst?.get(id) ?? "ok";
  const running = scan.state !== "done";
  const name = (id: number) => byId.get(id)?.name ?? `#${id}`;

  const detail = (i: Issue) => {
    const parts: string[] = [];
    const v = byId.get(i.productId)?.variants.find((x) => x.id === i.variantId);
    if (v) parts.push(t.o.option(v.label));
    if (i.conflictsWith) parts.push(t.o.sameSku(i.value, i.conflictsWith.map(name).join(", ")));
    return parts.join(" · ") || byId.get(i.productId)?.sku;
  };
  const first = useMemo(
    () => (result ? queryProducts(products, result.issues, { q: "", status: "", cat: "", sort: "" }).rows.filter((p) => worst!.has(p.id)) : []),
    [products, result, worst],
  );

  return (
    <>
      <section className="status" aria-busy={running}>
        <div>
          <h1>
            {running
              ? scan.state === "idle" ? t.o.first : t.o.reading(scan.read, products.length)
              : worst!.size ? t.o.headline(worst!.size) : t.o.allGood}
          </h1>
          <p>
            {t.o.total(products.length)}
            {jobs[0] && <> · {t.o.last(time(jobs[0].at))}</>}
          </p>
        </div>
        <button type="button" className="btn light" onClick={checkNow} disabled={running}>
          <RefreshCw size={18} aria-hidden="true" className={running ? "spin" : ""} />
          {running ? t.o.scanning : t.o.scan}
        </button>
        <div className="bar" data-on={running}><i style={{ transform: `scaleX(${scan.read / products.length})` }} /></div>
      </section>

      <nav className="counts" aria-label={t.o.counts}>
        {STATUSES.map((s) => (
          <Link key={s} href={`/products?status=${s}`} className={s}>
            <span className={`tag ${s}`}>{t.severity[s]}</span>
            <strong>{worst ? products.filter((p) => stateOf(p.id) === s).length : "–"}<small>{worst && t.o.unit}</small></strong>
            <span>{t.o.countHelp[s]}</span>
          </Link>
        ))}
      </nav>

      <div className="cols">
        <div>
          {first.length > 0 && result && (
            <section className="card list-card">
              <h2>{t.o.look}</h2>
              <p className="help">{t.o.lookHelp}</p>
              <ProductRows products={first.slice(0, 6)} issues={result.issues} />
              <Link href="/issues" className="btn ghost more">{t.o.seeAll(worst!.size)}</Link>
            </section>
          )}

          {groups.length > 0 && (
            <section className="card">
              <h2>{t.o.first5}</h2>
              <p className="help">{t.o.order}</p>
              <div className="rules">
                {groups.map((g) => (
                  <details key={g.rule}>
                    <summary aria-label={`${t.rules[g.rule].title}, ${t.severity[g.severity]}, ${t.o.seeProducts(g.productIds.length)}`}>
                      <span className={`tag ${g.severity}`}>{t.severity[g.severity]}</span>
                      <span className="rule-text"><b>{t.rules[g.rule].title}</b><small>{t.rules[g.rule].body}</small></span>
                      <span className="num">{t.o.products(g.productIds.length)}</span>
                      <ChevronDown size={20} aria-hidden="true" />
                    </summary>
                    <ul>
                      {g.issues.map((i) => (
                        <li key={`${i.productId}-${i.variantId ?? 0}`}><b>{name(i.productId)}</b><span>{detail(i)}</span></li>
                      ))}
                      <li><Link className="link" href={`/issues?rule=${g.rule}`}>{t.l.seeIssues}</Link></li>
                    </ul>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>

        <div>
          <section className="card">
            <h2>{t.o.recent}</h2>
            {jobs.length ? (
              <ul className="list">
                {jobs.map((j) => (
                  <li key={j.at}><b>{time(j.at)}</b><span>{t.o.recentRow(j.total, j.flagged)}</span></li>
                ))}
              </ul>
            ) : <p className="help">{t.o.noRecent}</p>}
          </section>
          {result && result.exceptions.length > 0 && (
            <section className="card">
              <h2>{t.o.skipped}</h2>
              <p className="help">{t.o.skippedHelp}</p>
              <ul className="list">
                {result.exceptions.map((e) => (
                  <li key={`${e.productId}-${e.reason}`}><b>{name(e.productId)}</b><span>{t.exceptions[e.reason]}</span></li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
