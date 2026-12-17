"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { markFromList } from "@/lib/nav";
import { money, weight } from "@/lib/present";
import { worstByProduct } from "@/lib/rules";
import type { Issue, Product } from "@/lib/types";
import { useApp } from "./app-provider";
import { StatusTag } from "./list-kit";

export function ProductRows({ products, issues }: { products: Product[]; issues: Issue[] }) {
  const { t, lang } = useApp();
  const worst = useMemo(() => worstByProduct(issues), [issues]);
  return (
    <>
      <div className="row head product-row" aria-hidden="true"><span>{t.l.status}</span><span>{t.l.product}</span><span>{t.l.issues}</span><span>{t.l.price}</span><span>{t.l.weight}</span><span /></div>
      <ul className="rows-list">
        {products.map((p) => {
          const mine = [...new Set(issues.filter((i) => i.productId === p.id).map((i) => t.rules[i.rule].title))];
          return (
            <li key={p.id}>
              <Link href={`/products/${p.id}`} className="row product-row" onClick={markFromList}>
                <StatusTag status={worst.get(p.id) ?? "ok"} />
                <span className="c-main"><b>{p.name}</b><small>{p.sku}</small></span>
                <span className="c-issue">{mine.join(", ") || "–"}</span>
                <span className="c-num">{p.isPriceHidden ? "–" : money(p.price, lang)}</span>
                <span className="c-num c-weight">{p.type === "digital" ? "–" : weight(p.weight)}</span>
                <ChevronRight size={20} aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
