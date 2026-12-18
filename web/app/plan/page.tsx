"use client";

import { useApp } from "@/components/app-provider";

export default function PlanPage() {
  const { t } = useApp();
  return (
    <>
      <div className="page-head"><h1>{t.nav.plan}</h1></div>
      <section className="card plan"><h2>{t.plan.title}</h2><p>{t.plan.body}</p></section>
    </>
  );
}
