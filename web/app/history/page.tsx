"use client";

import { ArrowRight, TriangleAlert, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useApp } from "@/components/app-provider";
import { Chips, More, NoMatch, SearchBox, useListParams, Waiting } from "@/components/list-kit";
import { useTargetText } from "@/components/use-target-text";
import type { Applied, Failure } from "@/lib/changes";

export default function HistoryPage() {
  const { t, log, scan, undo, notify, mode, shared, me, members } = useApp();
  const h = t.c.h;
  const { name, what, show, time } = useTargetText();
  const f = useListParams();
  const [target, setTarget] = useState<Applied | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<Record<string, Failure>>({});
  const dialog = useRef<HTMLDialogElement>(null);

  const kind = f.get("kind");
  const found = log.filter((a) => f.q.toLowerCase().split(/\s+/).every((w) => name(a).toLowerCase().includes(w)));
  const rows = found.filter((a) => !kind || (kind === "undone") === !!a.undo);
  const why = (a: Applied, x: Failure) =>
    x.kind === "conflict" ? h.fail.conflict(show(a, x.current)) : x.kind === "invalid" ? t.c.error[x.error] : h.fail[x.kind];
  const afterText = (a: Applied) => (a.field === "images" && !a.undo ? `${h.addedImage}: ${a.after}` : show(a, a.after));

  const who = (id?: string) => (members.length > 1 && members.find((m) => m.id === id)?.label) || "";
  const ask = (a: Applied) => {
    setTarget(a);
    dialog.current?.showModal();
  };
  const run = async () => {
    if (!target) return;
    setBusy(true);
    const x = await undo(target.id);
    setBusy(false);
    dialog.current?.close();
    setFailed((m) => { const n = { ...m }; if (x) n[target.id] = x; else delete n[target.id]; return n; });
    if (!x) notify(h.done);
  };

  const head = <div className="page-head"><h1>{t.nav.history}</h1><p>{h.intro}</p></div>;
  if (!scan.result) return <>{head}<Waiting /></>;
  return (
    <>
      {head}
      {log.length === 0 ? (
        <section className="card none">
          <b>{h.empty}</b>
          <p>{h.emptyHelp}</p>
          <Link href="/changes" className="btn ghost">{t.c.openChanges}</Link>
        </section>
      ) : (
        <section className="card">
          <div className="filters">
            <SearchBox label={h.search} value={f.rawQ} onChange={f.setQ} />
            <Chips label={h.kind} value={kind} onChange={(v) => f.set({ kind: v })} options={[
              { key: "", text: t.l.all, count: found.length },
              { key: "saved", text: h.saved, count: found.filter((a) => !a.undo).length },
              { key: "undone", text: h.undone, count: found.filter((a) => a.undo).length },
            ]} />
          </div>
          {rows.length === 0 ? <NoMatch onClear={f.clear} /> : (
            <ul className="drafts log">
              {rows.slice(0, f.shown).map((a) => (
                <li key={a.id}>
                  <div className="d-name"><b>{name(a)}</b><small>{what(a)} · {a.undo ? h.undone : h.saved} {time(a.at)}{who(a.by) && ` · ${who(a.by)}`}</small></div>
                  <div className="diff">
                    <div><small>{t.c.before}</small><span className="old">{a.field === "images" && a.undo ? h.addedImage : show(a, a.before)}</span></div>
                    <ArrowRight size={20} aria-hidden="true" />
                    <div><small>{t.c.after}</small><span className="new">{a.field === "images" && a.undo ? h.removeImage : afterText(a)}</span></div>
                  </div>
                  {!a.undo && (
                    <div className="d-act">
                      {a.undoneAt ? <small className="undone">{h.already(time(a.undoneAt))}</small> : me.can && (
                        <button type="button" className="btn ghost" onClick={() => ask(a)} aria-label={`${h.undo}: ${name(a)}, ${what(a)}`}><Undo2 size={18} aria-hidden="true" />{h.undo}</button>
                      )}
                    </div>
                  )}
                  {failed[a.id] && !a.undoneAt && <div className="d-fail" role="alert"><TriangleAlert size={18} aria-hidden="true" /><p>{why(a, failed[a.id])}</p></div>}
                </li>
              ))}
            </ul>
          )}
          <More total={rows.length} shown={f.shown} set={f.set} />
        </section>
      )}
      <p className="help scope">{h.scope[mode === "demo" ? "demo" : shared ? "shared" : "local"]}</p>

      <dialog ref={dialog} className="confirm" aria-labelledby="undo-title" onCancel={(e) => busy && e.preventDefault()}>
        {target && (
          <>
            <h2 id="undo-title">{h.confirm}</h2>
            <p><strong>{name(target)}</strong> · {what(target)}</p>
            <dl className="facts">
              <div><dt>{h.nowValue}</dt><dd>{afterText(target)}</dd></div>
              <div><dt>{h.backTo}</dt><dd><strong>{target.field === "images" ? h.removeImage : show(target, target.before)}</strong></dd></div>
            </dl>
            <p>{h.confirmHelp}</p>
            <div className="confirm-act">
              <button type="button" className="btn ghost" disabled={busy} onClick={() => dialog.current?.close()}>{t.c.cancel}</button>
              <button type="button" className="btn primary" disabled={busy} onClick={run}>{busy ? h.undoing : h.yes}</button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
