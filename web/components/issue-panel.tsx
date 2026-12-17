"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { issueValue } from "@/lib/present";
import type { Issue } from "@/lib/types";
import { useApp } from "./app-provider";
import { StatusTag } from "./list-kit";


export function IssuePanel({ issue, onClose }: { issue: Issue | null; onClose: () => void }) {
  const { t, lang, products, me, changePolicy, notify } = useApp();
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (issue && d && !d.open) d.showModal();
  }, [issue]);
  if (!issue) return null;
  const p = products.find((x) => x.id === issue.productId)!;
  return (
    <dialog ref={ref} className="panel" aria-labelledby="panel-title" onClose={onClose} onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
      <div className="panel-in">
        <div className="panel-top">
          <StatusTag status={issue.severity} />
          <button type="button" className="icon-btn" aria-label={t.l.close} onClick={() => ref.current?.close()}><X size={22} aria-hidden="true" /></button>
        </div>
        <h2 id="panel-title">{t.rules[issue.rule].title}</h2>
        <p className="panel-product">{p.name}</p>
        <dl className="facts">
          <div><dt>{t.l.why}</dt><dd>{t.rules[issue.rule].body}</dd></div>
          <div><dt>{t.l.current}</dt><dd><strong>{issueValue(issue, p, t, lang)}</strong></dd></div>
          <div><dt>{t.l.field}</dt><dd><code>{issue.field}</code></dd></div>
          <div><dt>{t.l.note}</dt><dd>{t.notes[issue.rule]}</dd></div>
        </dl>
        <Link href={`/products/${p.id}/fix`} className="btn primary">{t.c.fix}</Link>
        <Link href={`/products/${p.id}`} className="btn ghost">{t.l.openProduct}</Link>
        {me.owner && (
          <button type="button" className="btn ghost" disabled={busy} onClick={async () => {
            setBusy(true);
            const ok = await changePolicy({ kind: "skip", on: true, skip: { productId: p.id, rule: issue.rule, name: p.name } });
            setBusy(false);
            if (ok) { ref.current?.close(); notify(t.m.skipped); }
          }}>{t.m.skip}</button>
        )}
        <p className="help">{me.owner ? t.m.skipHelp : t.l.noAuto}</p>
      </div>
    </dialog>
  );
}
