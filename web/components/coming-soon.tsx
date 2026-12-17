"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useApp } from "./app-provider";

export function ComingSoon({ page, stage }: { page: "issues" | "products" | "changes" | "history" | "plan"; stage: number }) {
  const { t } = useApp();
  const p = t.pages[page];
  return (
    <>
      <div className="page-head"><h1>{p.title}</h1><p>{p.body}</p></div>
      <section className="card soon">
        <h2>{t.soon.badge(stage)}</h2>
        <ul>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
        <Link href="/" className="btn ghost"><ArrowLeft size={18} aria-hidden="true" />{t.soon.back}</Link>
      </section>
    </>
  );
}
