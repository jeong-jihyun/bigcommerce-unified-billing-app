"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useApp } from "@/components/app-provider";
import { LangSwitch } from "@/components/shell";
import { severityOf } from "@/lib/policy";
import { groupByRule, RULES } from "@/lib/rules";
import type { Severity } from "@/lib/types";

function Switch({ label, on, disabled, onChange }: { label: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return <button type="button" role="switch" className="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}><i /></button>;
}

export default function SettingsPage() {
  const { t, reset, scan, store, mode, products, policy, changePolicy, me, members, allowMember, viewAs, notify, shared } = useApp();
  const [busy, setBusy] = useState("");
  const m = t.m;
  const found = useMemo(() => new Map(groupByRule(scan.result?.issues ?? []).map((g) => [g.rule, g.productIds.length])), [scan.result]);
  const run = async (key: string, fn: () => Promise<unknown>) => { setBusy(key); await fn(); setBusy(""); };
  const locked = !me.owner;
  const others = members.filter((x) => x.id !== me.id);
  return (
    <>
      <div className="page-head"><h1>{t.nav.settings}</h1><p>{t.s.intro}</p></div>
      {scan.result && !me.owner && <p className="note">{mode === "live" && !shared ? m.unread : m.ownerOnly}</p>}

      {scan.result && <section className="card set">
        <h2>{m.rules}</h2>
        <p className="help">{policy.off.length === RULES.length ? m.allOff : m.rulesHelp}</p>
        <ul>
          {RULES.map(({ id }) => {
            const on = !policy.off.includes(id), title = t.rules[id].title;
            return (
              <li key={id} className={on ? undefined : "is-off"}>
                <span><b>{title}</b><small>{m.about[id]}</small><small className={on && found.get(id) ? "now has" : "now"}>{on ? m.found(found.get(id) ?? 0) : m.off}</small></span>
                <select aria-label={m.level(title)} value={severityOf(id, policy)} disabled={locked || !on} onChange={(e) => { const severity = e.target.value as Severity; void changePolicy({ kind: "severity", rule: id, severity }); }}>
                  {(["high", "medium", "low"] as const).map((s) => <option key={s} value={s}>{t.severity[s]}</option>)}
                </select>
                <Switch label={m.use(title)} on={on} disabled={locked} onChange={(v) => { void changePolicy({ kind: "rule", rule: id, on: v }); notify(m.turned(title, v)); }} />
              </li>
            );
          })}
        </ul>
      </section>}

      {scan.result && <section className="card set">
        <h2>{m.skips}{policy.skips.length > 0 && ` ${policy.skips.length}`}</h2>
        {policy.skips.length === 0 ? <p className="help">{m.skipsNone}</p> : (
          <ul>
            {policy.skips.map((s) => {
              const key = `${s.productId}:${s.rule}`, name = products.find((p) => p.id === s.productId)?.name ?? s.name;
              return (
                <li key={key}>
                  <span><b>{name}</b><small>{t.rules[s.rule].title}</small></span>
                  {me.owner && <button type="button" className="btn ghost" disabled={busy === key} aria-label={`${m.unskip}: ${name}`} onClick={() => void run(key, async () => { if (await changePolicy({ kind: "skip", on: false, skip: s })) notify(m.unskipped); })}>{m.unskip}</button>}
                </li>
              );
            })}
          </ul>
        )}
      </section>}

      {mode === "live" && me.owner && scan.result && <section className="card set">
        <h2>{m.team}</h2>
        <p className="help">{m.teamHelp}</p>
        {others.length === 0 ? <p className="help">{m.teamNone}</p> : (
          <ul>
            {others.map((x) => (
              <li key={x.id}>
                <span><b>{x.label || m.noName}</b><small>{m.staff}</small></span>
                <span className="allow">{m.allow}</span>
                <Switch label={m.allowOf(x.label || m.noName)} on={x.can} disabled={busy === x.id} onChange={(v) => void run(x.id, () => allowMember(x.id, v))} />
              </li>
            ))}
          </ul>
        )}
      </section>}

      <section className="card rows">
        <div><span><b>{t.s.store}: {store ? store.name : t.s.storeName}</b><small>{store ? t.s.storeLive(products.length) : t.s.storeState}</small></span></div>
        <div><span><b>{t.s.lang}</b><small>{t.s.langHelp}</small></span><LangSwitch /></div>
        {mode === "demo" && <div><span><b>{m.asStaff}</b><small>{m.asStaffHelp}</small></span><Switch label={m.asStaff} on={!me.owner} onChange={viewAs} /></div>}
        {mode === "demo" && <div>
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
