"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useApp } from "@/components/app-provider";
import { LangSwitch } from "@/components/shell";

export default function SettingsPage() {
  const { t, reset, scan, store, products } = useApp();
  return (
    <>
      <div className="page-head"><h1>{t.nav.settings}</h1><p>{t.s.intro}</p></div>
      <section className="card rows">
        <div><span><b>{t.s.store}: {store ? store.name : t.s.storeName}</b><small>{store ? t.s.storeLive(products.length) : t.s.storeState}</small></span></div>
        <div><span><b>{t.s.lang}</b><small>{t.s.langHelp}</small></span><LangSwitch /></div>
        <div><span><b>{t.s.later}</b><small>{t.s.laterBody}</small></span></div>
        {!store && <div>
          <span><b>{t.s.reset}</b><small>{t.s.resetHelp}</small></span>
          <button type="button" className="btn ghost" onClick={reset} disabled={scan.state !== "done"}>{t.s.resetDo}</button>
        </div>}
      </section>
      <section className="card rows only-tabs">
        <Link href="/history"><b>{t.s.history}</b><ChevronRight size={20} aria-hidden="true" /></Link>
        <Link href="/plan"><b>{t.s.plan}</b><ChevronRight size={20} aria-hidden="true" /></Link>
      </section>
    </>
  );
}
