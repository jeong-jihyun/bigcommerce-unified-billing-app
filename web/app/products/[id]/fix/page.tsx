"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useApp } from "@/components/app-provider";
import { FixForm } from "@/components/fix-form";
import { Waiting } from "@/components/list-kit";
import { type Item, itemsOf } from "@/lib/bulk";
import { targetId } from "@/lib/changes";

export default function FixPage() {
  const { id } = useParams<{ id: string }>();
  const { t, products, scan, drafts } = useApp();
  const p = products.find((x) => String(x.id) === id);
  const back = <Link href={p ? `/products/${p.id}` : "/products"} className="back"><ArrowLeft size={20} aria-hidden="true" />{p ? p.name : t.l.back}</Link>;
  if (!p) return <>{back}<div className="page-head"><h1>{t.l.notFound}</h1><p>{t.l.notFoundHelp}</p></div></>;
  if (!scan.result) return <>{back}<Waiting /></>;

  const found = itemsOf(scan.result.issues.filter((i) => i.productId === p.id));
  // 그사이 문제가 사라졌어도, 대기 중인 수정안은 여기서 고칠 수 있어야 한다.
  const waiting = drafts
    .filter((d) => d.productId === p.id && !found.some((f) => targetId(f.target) === d.id))
    .map((d): Item => ({ rule: d.rule, target: { productId: d.productId, variantId: d.variantId, field: d.field } }));
  const items = [...found, ...waiting];
  return (
    <>
      {back}
      <div className="page-head"><h1>{t.c.fixTitle(p.name)}</h1>{items.length > 0 && <p>{t.c.fixIntro}</p>}</div>
      {items.length === 0 ? <section className="card"><p>{t.c.nothing}</p></section> : <FixForm items={items} />}
    </>
  );
}
