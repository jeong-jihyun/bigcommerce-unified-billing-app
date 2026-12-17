"use client";

import { Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import type { Status } from "@/lib/query";
import { useApp } from "./app-provider";

export const PAGE_SIZE = 20;

/** 조건을 주소에 담아, 뒤로 가기와 링크 공유로 같은 목록이 다시 열리게 한다. */
export function useListParams() {
  const params = useSearchParams();
  const [q, setQState] = useState(params.get("q") ?? "");
  const set = useCallback((patch: Record<string, string>) => {
    const next = new URLSearchParams(location.search);
    next.delete("n");
    for (const [k, v] of Object.entries(patch)) if (v) next.set(k, v); else next.delete(k);
    const qs = next.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
  }, []);
  return {
    q: q.trim(), rawQ: q,
    get: (k: string) => params.get(k) ?? "",
    shown: Math.max(PAGE_SIZE, Number(params.get("n")) || 0),
    set,
    setQ: (v: string) => { setQState(v); set({ q: v.trim() }); },
    clear: () => { setQState(""); window.history.replaceState(null, "", location.pathname); },
  };
}

export function SearchBox({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const { t } = useApp();
  return (
    <div className="search">
      <Search size={20} aria-hidden="true" />
      <input type="text" inputMode="search" enterKeyHint="search" autoComplete="off" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
      {value && <button type="button" aria-label={t.l.clear} onClick={() => onChange("")}><X size={18} aria-hidden="true" /></button>}
    </div>
  );
}

export function Chips({ label, value, options, onChange }: { label: string; value: string; options: { key: string; text: string; count: number }[]; onChange: (v: string) => void }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.key} type="button" aria-pressed={value === o.key} onClick={() => onChange(o.key)}>
          {o.text} <b>{o.count}</b>
        </button>
      ))}
    </div>
  );
}

export function Select({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <label className="select">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([k, text]) => <option key={k} value={k}>{text}</option>)}
      </select>
    </label>
  );
}

export function StatusTag({ status }: { status: Status }) {
  const { t } = useApp();
  return <span className={`tag ${status}`}>{t.severity[status]}</span>;
}

export function Waiting() {
  const { t } = useApp();
  return <section className="card"><p className="help" role="status">{t.l.waiting}</p></section>;
}

export function NoMatch({ onClear }: { onClear: () => void }) {
  const { t } = useApp();
  return (
    <div className="none" role="status">
      <b>{t.l.none}</b>
      <p>{t.l.noneHelp}</p>
      <button type="button" className="btn ghost" onClick={onClear}>{t.l.resetFilters}</button>
    </div>
  );
}

export function More({ total, shown, set }: { total: number; shown: number; set: (p: Record<string, string>) => void }) {
  const { t } = useApp();
  const left = total - shown;
  if (left <= 0) return null;
  return <button type="button" className="btn ghost more" onClick={() => set({ n: String(shown + PAGE_SIZE) })}>{t.l.more(Math.min(left, PAGE_SIZE))}</button>;
}
