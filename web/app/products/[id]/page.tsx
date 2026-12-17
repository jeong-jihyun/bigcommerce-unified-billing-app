"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/app-provider";
import { IssuePanel } from "@/components/issue-panel";
import { StatusTag } from "@/components/list-kit";
import { takeFromList } from "@/lib/nav";
import { issueValue, money, textValue, weight } from "@/lib/present";
import { worstByProduct } from "@/lib/rules";
import type { Issue, RuleId } from "@/lib/types";

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang, products, scan, drafts } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState<Issue | null>(null);
  const p = products.find((x) => String(x.id) === id);
  const back = (
    <button type="button" className="back" onClick={() => (takeFromList() ? router.back() : router.push("/products"))}>
      <ArrowLeft size={20} aria-hidden="true" />{t.l.back}
    </button>
  );
  if (!p) return <>{back}<div className="page-head"><h1>{t.l.notFound}</h1><p>{t.l.notFoundHelp}</p></div></>;

  const issues = scan.result?.issues.filter((i) => i.productId === p.id);
  const bad = (rule: RuleId, variantId?: number) => issues?.some((i) => i.rule === rule && i.variantId === variantId) ?? false;
  const facts: [string, string, boolean][] = [
    [t.l.sku, p.sku || t.l.empty, bad("CAT-003")],
    [t.l.price, p.isPriceHidden ? t.l.hidden : money(p.price, lang), bad("CAT-004")],
    [t.l.weight, p.type === "digital" ? "–" : weight(p.weight), bad("CAT-005")],
    [t.l.type, t.l[p.type], false],
    [t.l.cat, p.category, false],
    [t.l.image, t.l.images(p.imageCount), bad("CAT-001")],
    [t.l.desc, textValue(p.description, t), bad("CAT-002")],
    [t.l.meta, p.metaDescription || t.l.empty, bad("CAT-006")],
  ];

  return (
    <>
      {back}
      <div className="page-head title-tag">
        <h1>{p.name}</h1>
        {scan.result && <StatusTag status={worstByProduct(issues!).get(p.id) ?? "ok"} />}
      </div>
      <div className="cols">
        <div>
          <section className="card">
            <h2>{t.l.info}</h2>
            <dl className="facts wide">
              {facts.map(([k, v, flag]) => <div key={k} className={flag ? "bad" : undefined}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </section>
          {p.variants.length > 0 && (
            <section className="card">
              <h2>{t.l.options}</h2>
              <div className="scroll">
                <table>
                  <thead><tr><th>{t.l.option}</th><th>{t.l.sku}</th><th>{t.l.price}</th><th>{t.l.weight}</th></tr></thead>
                  <tbody>
                    {p.variants.map((v) => (
                      <tr key={v.id}>
                        <th scope="row">{v.label}</th>
                        <td className={bad("CAT-003", v.id) ? "bad" : undefined}>{v.sku.trim() || t.l.empty}</td>
                        <td className={bad("CAT-004", v.id) ? "bad" : undefined}>{v.price === null ? t.l.inherits : money(v.price, lang)}</td>
                        <td className={bad("CAT-005", v.id) ? "bad" : undefined}>{v.weight === null ? t.l.inherits : weight(v.weight)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
        <div>
          <section className="card">
            <h2>{t.l.issues}</h2>
            {!issues ? <p className="help">{t.l.waiting}</p> : issues.length === 0 ? <p className="help">{t.l.noIssues}</p> : (
              <ul className="rows-list">
                {issues.map((i) => (
                  <li key={`${i.rule}-${i.variantId ?? 0}`}>
                    <button type="button" className="row mini-row" onClick={() => setOpen(i)}>
                      <StatusTag status={i.severity} />
                      <span className="c-main"><b>{t.rules[i.rule].title}</b><small>{issueValue(i, p, t, lang)}</small></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {issues && issues.length > 0 && <Link href={`/products/${p.id}/fix`} className="btn primary">{t.c.fix}</Link>}
            {drafts.some((d) => d.productId === p.id) && <p className="help">{t.c.pending}. <Link className="link" href="/changes">{t.c.openChanges}</Link></p>}
          </section>
        </div>
      </div>
      <IssuePanel issue={open} onClose={() => setOpen(null)} />
    </>
  );
}
