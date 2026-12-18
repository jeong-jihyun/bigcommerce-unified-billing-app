"use client";

import { ClipboardCheck, CreditCard, History, LayoutDashboard, Package, PencilLine, Settings, Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { STORE_APP_URL } from "@/lib/store-info";
import { useApp } from "./app-provider";

const SIDE = [
  { key: "overview", href: "/", Icon: LayoutDashboard },
  { key: "issues", href: "/issues", Icon: ClipboardCheck },
  { key: "products", href: "/products", Icon: Package },
  { key: "changes", href: "/changes", Icon: PencilLine },
  { key: "history", href: "/history", Icon: History },
  { key: "plan", href: "/plan", Icon: CreditCard },
  { key: "settings", href: "/settings", Icon: Settings },
] as const;
const TABS = [
  { key: "overview", on: ["/"] },
  { key: "issues", on: ["/issues"] },
  { key: "products", on: ["/products"] },
  { key: "changes", on: ["/changes", "/history"] },
  { key: "settings", on: ["/settings", "/plan"] },
] as const;

function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Catalog Check">
      <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="var(--navy)" />
        <rect x="7" y="7" width="8" height="8" rx="2" fill="#fff" />
        <rect x="17" y="7" width="8" height="8" rx="2" fill="#fff" />
        <rect x="7" y="17" width="8" height="8" rx="2" fill="#fff" />
        <path d="m17.5 21 2.6 2.8 5-5.6" fill="none" stroke="#7fb0ff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Catalog Check</span>
    </Link>
  );
}

export function LangSwitch() {
  const { lang, setLang, t } = useApp();
  return (
    <div className="lang" role="group" aria-label={t.language}>
      <button type="button" lang="ko" aria-pressed={lang === "ko"} onClick={() => setLang("ko")}>한국어</button>
      <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { t, toast, drafts, store, problem, retry, scan, mode, startDemo } = useApp();
  const badge = (key: string) => key === "changes" && drafts.length > 0 && <span className="badge" title={t.c.waiting(drafts.length)}>{drafts.length}</span>;
  const path = usePathname().replace(/^\/products\/.*/, "/products").replace(/^\/bulk$/, "/issues");
  if (mode === "welcome") {
    return (
      <div className="welcome">
        <header><Logo /><LangSwitch /></header>
        <main>
          <section className="card">
            <h1>{t.w.title}</h1>
            <p>{t.intro}</p>
            <a className="btn primary" href={STORE_APP_URL}><Store size={20} aria-hidden="true" />{t.w.open}</a>
            <small>{t.w.openHelp}</small>
            <hr />
            <button type="button" className="btn ghost" onClick={startDemo}>{t.w.demo}</button>
            <small>{t.w.demoHelp}</small>
          </section>
        </main>
      </div>
    );
  }
  return (
    <div className="shell">
      <aside className="side">
        <Logo />
        <nav aria-label={t.menu}>
          {SIDE.map(({ key, href, Icon }) => (
            <Link key={key} href={href} aria-current={path === href ? "page" : undefined}>
              <Icon size={20} aria-hidden="true" />
              {t.nav[key]}
              {badge(key)}
            </Link>
          ))}
        </nav>
        <LangSwitch />
      </aside>
      <header className="top">
        <Logo />
        <LangSwitch />
      </header>
      <main>
        <p className="intro">{t.intro}</p>
        {mode === "demo" ? (
          <div className="sample"><p>{t.demo}</p><a className="btn ghost" href={STORE_APP_URL}>{t.w.open}</a></div>
        ) : <p className={store ? "demo on" : "demo"}>{store ? t.live(store.name) : mode === "live" && !problem ? t.w.connecting : ""}</p>}
        {problem && (
          <section className="card problem" role="alert">
            <h2>{t.problem[problem].title}</h2>
            <p>{t.problem[problem].body}</p>
            {problem === "failed" && <button type="button" className="btn ghost" onClick={retry}>{t.retry}</button>}
          </section>
        )}
        {(!problem || scan.result) && children}
      </main>
      <nav className="tabs" aria-label={t.menu}>
        {TABS.map(({ key, on }) => {
          const { href, Icon } = SIDE.find((s) => s.key === key)!;
          return (
            <Link key={key} href={href} aria-current={(on as readonly string[]).includes(path) ? "page" : undefined}>
              <Icon size={22} aria-hidden="true" />
              {t.navShort[key]}
              {badge(key)}
            </Link>
          );
        })}
      </nav>
      <div className="toast-area" role="status" aria-live="polite">
        {toast && <p key={toast.id} className="toast">{toast.text}</p>}
      </div>
    </div>
  );
}
