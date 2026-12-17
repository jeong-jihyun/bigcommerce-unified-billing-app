"use client";

import { ArrowRight, Check, Trash2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { type DemoCase, type Outcome, useApp } from "@/components/app-provider";
import { Select, Waiting } from "@/components/list-kit";
import type { Draft, Target } from "@/lib/changes";
import { fieldValue } from "@/lib/present";

export default function ChangesPage() {
  const { t, lang, products, store, scan, drafts, log, putDrafts, approve, notify } = useApp();
  const [off, setOff] = useState<Set<string>>(new Set()); // 기본은 모두 선택, 뺀 것만 기억
  const [demo, setDemo] = useState<DemoCase>("ok");
  const [step, setStep] = useState<{ n: number; of: number } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const blocked = (d: Draft) => d.failure?.kind === "conflict" || d.failure?.kind === "gone" || d.failure?.kind === "invalid";
  const open = drafts.filter((d) => !blocked(d));
  const picked = open.filter((d) => !off.has(d.id));
  const name = (x: Target) => byId.get(x.productId)?.name ?? `#${x.productId}`;
  const what = (x: Target) => {
    const v = byId.get(x.productId)?.variants.find((y) => y.id === x.variantId);
    return (v ? `${t.c.option(v.label)} · ` : "") + t.c.label[x.field];
  };
  const show = (x: Target, v: Draft["before"]) => fieldValue(x.field, v, t, lang);
  const why = (d: Draft) =>
    d.failure?.kind === "conflict" ? t.c.fail.conflict(show(d, d.failure.current))
      : d.failure?.kind === "invalid" ? t.c.error[d.failure.error]
      : d.failure && t.c.fail[d.failure.kind];
  const toggle = (id: string) => setOff((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });

  const run = async () => {
    const ids = picked.map((d) => d.id);
    setOutcome(null);
    setStep({ n: 0, of: ids.length });
    const r = await approve(ids, demo, (n) => setStep({ n, of: ids.length }));
    setStep(null);
    setDemo("ok");
    dialog.current?.close();
    if (r) setOutcome(r);
    requestAnimationFrame(() => top.current?.focus());
  };

  if (!scan.result) return <><div className="page-head"><h1>{t.nav.changes}</h1></div><Waiting /></>;
  return (
    <>
      <div className="page-head"><h1>{t.nav.changes}</h1><p>{t.c.intro}</p></div>

      <div ref={top} tabIndex={-1} className="outcome-slot" role="status">
        {outcome && (
          <section className={`outcome ${outcome.failed ? "bad" : "good"}`}>
            {outcome.failed ? <TriangleAlert size={24} aria-hidden="true" /> : <Check size={24} aria-hidden="true" />}
            <div>
              <b>{!outcome.failed ? t.c.resultAll(outcome.saved) : outcome.saved ? t.c.resultSome(outcome.saved, outcome.failed) : t.c.resultNone(outcome.failed)}</b>
              {outcome.failed > 0 && <p>{t.c.resultHelp}</p>}
            </div>
          </section>
        )}
      </div>

      {drafts.length === 0 ? (
        <section className="card none">
          <b>{t.c.emptyTitle}</b>
          <p>{t.c.emptyHelp}</p>
          <Link href="/issues" className="btn ghost">{t.c.goIssues}</Link>
        </section>
      ) : (
        <section className="card">
          <div className="wait-head">
            <h2>{t.c.waiting(drafts.length)}</h2>
            {open.length > 1 && (
              <label className="check"><input type="checkbox" checked={picked.length === open.length} onChange={(e) => setOff(e.target.checked ? new Set() : new Set(open.map((d) => d.id)))} />{t.c.selectAll}</label>
            )}
          </div>
          <ul className="drafts">
            {drafts.map((d) => (
              <li key={d.id} className={d.failure ? "failed" : undefined}>
                <label className="check"><input type="checkbox" aria-label={t.c.select(`${name(d)}, ${what(d)}`)} disabled={blocked(d)} checked={!blocked(d) && !off.has(d.id)} onChange={() => toggle(d.id)} /></label>
                <div className="d-name"><b>{name(d)}</b><small>{what(d)}</small></div>
                <div className="diff">
                  <div><small>{t.c.before}</small><span className="old">{show(d, d.before)}</span></div>
                  <ArrowRight size={20} aria-hidden="true" />
                  <div><small>{t.c.after}</small><span className="new">{show(d, d.after)}</span></div>
                </div>
                <div className="d-act">
                  <Link className="link" href={`/products/${d.productId}/fix`}>{t.c.edit}</Link>
                  <button type="button" className="icon-btn" aria-label={`${t.c.remove}: ${name(d)}, ${what(d)}`} title={t.c.remove} onClick={() => { putDrafts([], [d.id]); notify(t.c.removed); }}><Trash2 size={20} aria-hidden="true" /></button>
                </div>
                {d.failure && (
                  <div className="d-fail">
                    <TriangleAlert size={18} aria-hidden="true" />
                    <p><b>{t.c.failed}.</b> {why(d)}</p>
                    {d.failure.kind === "conflict" && (
                      <button type="button" className="btn ghost" onClick={() => {
                        const { failure, ...rest } = d;
                        if (failure?.kind === "conflict") putDrafts([{ ...rest, before: failure.current }]);
                        notify(t.c.rebased);
                      }}>{t.c.rebase}</button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <div className="approve-bar">
            <button type="button" className="btn primary" disabled={picked.length === 0} onClick={() => dialog.current?.showModal()}>{picked.length ? t.c.approve(picked.length) : t.c.pickOne}</button>
          </div>
        </section>
      )}

      <section className="card after-card">
        <h2>{t.c.done}</h2>
        {log.length === 0 ? <p className="help">{t.c.doneEmpty}</p> : (
          <ul className="list">
            {log.slice(0, 5).map((a) => (
              <li key={a.id}>
                <b>{name(a)}</b>
                <span>{what(a)}: {show(a, a.before)} → {show(a, a.after)}</span>
                <span>{t.c.applied} · {new Intl.DateTimeFormat(lang, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(a.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <dialog ref={dialog} className="confirm" aria-labelledby="confirm-title" onCancel={(e) => step && e.preventDefault()}>
        <h2 id="confirm-title">{t.c.confirmTitle(step?.of ?? picked.length)}</h2>
        <p>{t.c.confirmHelp}</p>
        <p>{store ? t.c.confirmLive(store.name) : t.c.confirmDemo}</p>
        {step ? (
          <div className="working" role="status"><p>{t.c.applying(step.n, step.of)}</p><div className="bar"><i style={{ transform: `scaleX(${step.n / step.of})` }} /></div></div>
        ) : (
          <>
            {!store && <Select label={t.c.demo} value={demo} onChange={(v) => setDemo(v as DemoCase)} options={Object.entries(t.c.demoOpt)} />}
            <div className="confirm-act">
              <button type="button" className="btn ghost" onClick={() => dialog.current?.close()}>{t.c.cancel}</button>
              <button type="button" className="btn primary" onClick={run}>{t.c.confirmYes}</button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
