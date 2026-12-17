"use client";

import { useMemo } from "react";
import { useApp } from "@/components/app-provider";
import { Chips, More, NoMatch, SearchBox, Select, useListParams, Waiting } from "@/components/list-kit";
import { ProductRows } from "@/components/product-rows";
import { queryProducts, STATUSES } from "@/lib/query";

export default function ProductsPage() {
  const { t, products, scan } = useApp();
  const f = useListParams();
  const issues = scan.result?.issues;
  const status = f.get("status"), cat = f.get("cat"), sort = f.get("sort");
  const cats = useMemo(() => [...new Set(products.map((p) => p.category))].sort(), [products]);
  const view = useMemo(() => issues && queryProducts(products, issues, { q: f.q, status, cat, sort }), [issues, products, f.q, status, cat, sort]);

  return (
    <>
      <div className="page-head"><h1>{t.nav.products}</h1><p>{t.l.productsIntro(products.length)}</p></div>
      {!view || !issues ? <Waiting /> : (
        <section className="card list-card">
          <div className="filters">
            <SearchBox label={t.l.searchProducts} value={f.rawQ} onChange={f.setQ} />
            <Select label={t.l.cat} value={cat} onChange={(v) => f.set({ cat: v })} options={[["", t.l.allCats], ...cats.map((c): [string, string] => [c, c])]} />
            <Select label={t.l.sort} value={sort} onChange={(v) => f.set({ sort: v })} options={[["", t.l.sortSev], ["name", t.l.sortName], ["price", t.l.sortPrice]]} />
            <Chips label={t.l.filterStatus} value={status} onChange={(v) => f.set({ status: v })} options={[
              { key: "", text: t.l.all, count: view.counts.all },
              ...STATUSES.map((s) => ({ key: s, text: t.severity[s], count: view.counts[s] })),
            ]} />
          </div>
          {view.rows.length === 0 ? <NoMatch onClear={f.clear} /> : (
            <>
              <ProductRows products={view.rows.slice(0, f.shown)} issues={issues} />
              <More total={view.rows.length} shown={f.shown} set={f.set} />
            </>
          )}
        </section>
      )}
    </>
  );
}
