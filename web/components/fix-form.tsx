"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { type Item, planDrafts } from "@/lib/bulk";
import { type InputError, rawOf, readValue, suggest, targetId } from "@/lib/changes";
import { severityOf } from "@/lib/policy";
import { fieldValue, unitOf } from "@/lib/present";
import { useApp } from "./app-provider";
import { StatusTag } from "./list-kit";

/** 고칠 값을 넣는 칸들. 상품 하나를 고칠 때와 여러 상품을 한꺼번에 고칠 때 함께 쓴다. */
export function FixForm({ items, bulk = false, children }: { items: Item[]; bulk?: boolean; children?: React.ReactNode }) {
  const { t, lang, products, drafts, putDrafts, policy } = useApp();
  const router = useRouter();
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, InputError>>({});
  const [none, setNone] = useState(false);
  const [busy, setBusy] = useState(false);

  const reserved = drafts.filter((d) => d.field === "sku").map((d) => ({ id: d.id, sku: String(d.after) }));
  const rows = items.map(({ rule, target }) => {
    const key = targetId(target);
    const draft = drafts.find((d) => d.id === key);
    const tip = suggest(products, target, reserved.filter((r) => r.id !== key).map((r) => r.sku));
    const raw = typed[key] ?? (draft ? rawOf(draft.field, draft.after) : bulk ? (tip?.value ?? "") : "");
    if (target.field === "sku" && raw) reserved.push({ id: key, sku: raw }); // 다음 칸이 같은 번호를 제안하지 않게
    return { rule, target, key, draft, raw, tip, p: products.find((x) => x.id === target.productId)! };
  });
  const filled = rows.filter((r) => r.raw.trim()).length;

  const change = (key: string, v: string) => {
    setTyped((x) => ({ ...x, [key]: v }));
    setErrors((x) => { const next = { ...x }; delete next[key]; return next; });
    setNone(false);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { next, wrong } = planDrafts(products, rows, drafts);
    const cleared = rows.filter((r) => !r.raw.trim() && r.draft).map((r) => r.key);
    setErrors(wrong);
    const firstBad = rows.find((r) => wrong[r.key]);
    if (firstBad) return document.getElementById(firstBad.key)?.focus();
    if (next.length === 0 && cleared.length === 0) return setNone(true);
    setBusy(true);
    const ok = await putDrafts(next, cleared);
    setBusy(false);
    if (ok) router.push("/changes"); // 저장하지 못했으면 넣은 값을 그대로 두고 머문다
  };

  return (
    <form className="card fix" onSubmit={submit} noValidate>
      {rows.map(({ rule, target, key, raw, tip, p }) => {
        const v = p.variants.find((x) => x.id === target.variantId);
        const long = target.field === "description" || target.field === "meta_description";
        const common = {
          id: key, value: raw, placeholder: t.c.hint[target.field], autoComplete: "off",
          "aria-invalid": !!errors[key], "aria-describedby": `${key}-e`,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(key, e.target.value),
        };
        const auto = bulk && tip && raw === tip.value;
        return (
          <div className="fix-row" key={key}>
            <div className="fix-what">
              {!bulk && <StatusTag status={severityOf(rule, policy)} />}
              <b>{bulk ? p.name : t.rules[rule].title}</b>
              <p>{v && `${t.c.option(v.label)} · `}{t.c.now}: <strong>{fieldValue(target.field, readValue(products, target)!, t, lang)}</strong></p>
            </div>
            <div className="fix-input">
              <label htmlFor={key}>{t.c.label[target.field]}{unitOf(target.field)}</label>
              {long ? <textarea rows={target.field === "description" ? 4 : 3} {...common} />
                : <input type="text" inputMode={target.field === "price" || target.field === "weight" ? "decimal" : target.field === "images" ? "url" : "text"} {...common} />}
              <p id={`${key}-e`} className="err" role="alert">{errors[key] && t.c.error[errors[key]]}</p>
              {tip && (auto || raw !== tip.value) && (
                <div className="tip">
                  {!auto && <button type="button" className="btn ghost" onClick={() => change(key, tip.value)}>{t.c.useSuggestion(tip.basis === "description" ? "" : fieldValue(target.field, tip.value, t, lang)).trim()}</button>}
                  <small>{auto && `${t.b.auto} `}{tip.basis === "median" ? t.c.basis.median(tip.count) : t.c.basis[tip.basis]}</small>
                </div>
              )}
              {bulk && raw && <button type="button" className="link clear" onClick={() => change(key, "")}>{t.b.leave}</button>}
            </div>
          </div>
        );
      })}
      {children}
      <div className="fix-end">
        <p className="err" role="alert">{none && t.c.fillOne}</p>
        <button type="submit" className="btn primary" disabled={busy}>{bulk && filled ? t.b.compare(filled) : t.c.toCompare}</button>
        <p className="help">{t.c.notYet}</p>
      </div>
    </form>
  );
}
