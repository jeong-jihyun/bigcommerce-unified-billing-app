"use client";

import { ArrowLeft, Download, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/app-provider";
import { FixForm } from "@/components/fix-form";
import { More, Select, useListParams, Waiting } from "@/components/list-kit";
import { itemsOf } from "@/lib/bulk";
import { CSV_MAX_BYTES, decode, importCsv, type Imported, toCsv } from "@/lib/csv";
import { DICT } from "@/lib/i18n";
import { issueValue } from "@/lib/present";
import { groupByRule } from "@/lib/rules";

type Read = { name: string; legacy: boolean; result: Imported | { error: "big" | "read" } };

function Excel() {
  const { t, lang, products, scan, drafts, putDrafts, notify } = useApp();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [read, setRead] = useState<Read | null>(null);
  const [busy, setBusy] = useState(false);
  const issues = scan.result!.issues;
  const b = t.b;

  const download = () => {
    const csv = toCsv(issues, products, b.head, { issue: (i) => t.rules[i.rule].title, now: (i, p) => issueValue(i, p, t, lang) });
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `catalog-check-${new Intl.DateTimeFormat("sv-SE").format(new Date())}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    notify(b.downloaded);
  };
  const open = async (f: File | undefined) => {
    if (input.current) input.current.value = ""; // 같은 파일을 고쳐 다시 올려도 읽게 한다
    if (!f) return;
    if (f.size > CSV_MAX_BYTES) return setRead({ name: f.name, legacy: false, result: { error: "big" } });
    try {
      const { text, legacy } = decode(await f.arrayBuffer());
      setRead({ name: f.name, legacy, result: importCsv(text, [DICT.ko.b.head, DICT.en.b.head], products, issues, drafts) });
    } catch { setRead({ name: f.name, legacy: false, result: { error: "read" } }); }
  };
  const r = read?.result;
  const save = async () => {
    if (!r || "error" in r) return;
    setBusy(true);
    const ok = await putDrafts(r.next);
    setBusy(false);
    if (ok) router.push("/changes");
  };
  return (
    <section className="card excel">
      <h2>{b.excel}</h2>
      <ol>{b.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <div className="excel-act">
        <button type="button" className="btn ghost" onClick={download}><Download size={20} aria-hidden="true" />{b.download(issues.length)}</button>
        <button type="button" className="btn ghost" onClick={() => input.current?.click()}><Upload size={20} aria-hidden="true" />{b.upload}</button>
        <input ref={input} type="file" accept=".csv,.txt,text/csv,text/plain,application/vnd.ms-excel" hidden aria-label={b.upload} onChange={(e) => void open(e.target.files?.[0])} />
      </div>
      <div role="status">
        {read && r && ("error" in r ? <p className="err">{read.name}: {b.error[r.error]}</p> : (
          <div className="read">
            <b>{r.next.length ? b.ready(r.next.length) : b.nothing}</b>
            <p className="help">{read.name} · {b.blank(r.blank)}</p>
            {read.legacy && r.next.length > 0 && <p className="note">{b.legacy}</p>}
            {r.skipped.length > 0 && (
              <>
                <p>{b.skipped(r.skipped.length)}</p>
                <ul>{r.skipped.slice(0, 20).map((s) => <li key={s.line}>{b.line(s.line)} {s.name}: {s.reason === "unknown" || s.reason === "notIssue" || s.reason === "twice" ? b.reason[s.reason] : t.c.error[s.reason]}</li>)}</ul>
                {r.skipped.length > 20 && <p className="help">{b.moreLines(r.skipped.length - 20)}</p>}
              </>
            )}
            {r.next.length > 0 && <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}>{b.compare(r.next.length)}</button>}
          </div>
        ))}
      </div>
    </section>
  );
}

function Bulk() {
  const { t, scan } = useApp();
  const f = useListParams();
  const groups = useMemo(() => groupByRule(scan.result?.issues ?? []), [scan.result]);
  const back = <Link href="/issues" className="back"><ArrowLeft size={20} aria-hidden="true" />{t.nav.issues}</Link>;
  const head = <div className="page-head"><h1>{t.b.title}</h1><p>{t.b.intro}</p></div>;
  if (!scan.result) return <>{back}{head}<Waiting /></>;
  const g = groups.find((x) => x.rule === f.get("rule")) ?? groups[0];
  if (!g) return <>{back}{head}<section className="card"><p>{t.l.noIssues}</p></section></>;
  const items = itemsOf(g.issues);
  return (
    <>
      {back}{head}
      <section className="card pick">
        <Select label={t.b.pick} value={g.rule} onChange={(v) => f.set({ rule: v })} options={groups.map((x): [string, string] => [x.rule, `${t.rules[x.rule].title} (${x.issues.length})`])} />
      </section>
      <FixForm key={g.rule} items={items.slice(0, f.shown)} bulk>
        {items.length > f.shown && <p className="note">{t.b.shown(f.shown, items.length)}</p>}
        <More total={items.length} shown={f.shown} set={f.set} />
      </FixForm>
      <Excel />
    </>
  );
}

export default function BulkPage() {
  return <Suspense><Bulk /></Suspense>;
}
