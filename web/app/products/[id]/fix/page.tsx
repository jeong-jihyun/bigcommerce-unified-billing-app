"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/app-provider";
import { StatusTag, Waiting } from "@/components/list-kit";
import { type Draft, type InputError, parseInput, rawOf, readValue, suggest, targetId, targetOf } from "@/lib/changes";
import { fieldValue, unitOf } from "@/lib/present";
import { severityOf } from "@/lib/policy";

export default function FixPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang, products, scan, drafts, putDrafts, policy } = useApp();
  const router = useRouter();
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, InputError>>({});
  const [none, setNone] = useState(false);
  const [busy, setBusy] = useState(false);
  const p = products.find((x) => String(x.id) === id);
  const back = <Link href={p ? `/products/${p.id}` : "/products"} className="back"><ArrowLeft size={20} aria-hidden="true" />{p ? p.name : t.l.back}</Link>;
  if (!p) return <>{back}<div className="page-head"><h1>{t.l.notFound}</h1><p>{t.l.notFoundHelp}</p></div></>;
  if (!scan.result) return <>{back}<Waiting /></>;

  const found = scan.result.issues.filter((i) => i.productId === p.id).map((i) => ({ rule: i.rule, target: targetOf(i) }));
  // 그사이 문제가 사라졌어도, 대기 중인 수정안은 여기서 고칠 수 있어야 한다.
  const waiting = drafts
    .filter((d) => d.productId === p.id && !found.some((f) => targetId(f.target) === d.id))
    .map((d): (typeof found)[number] => ({ rule: d.rule, target: { productId: d.productId, variantId: d.variantId, field: d.field } }));
  const rows = [...found, ...waiting].map(({ rule, target }) => {
    const key = targetId(target);
    const draft = drafts.find((d) => d.id === key);
    const raw = typed[key] ?? (draft ? rawOf(draft.field, draft.after) : "");
    const reserved = drafts.filter((d) => d.field === "sku" && d.id !== key).map((d) => String(d.after));
    return { rule, target, key, draft, raw, tip: suggest(products, target, reserved) };
  });

  const change = (key: string, v: string) => {
    setTyped((x) => ({ ...x, [key]: v }));
    setErrors((x) => { const next = { ...x }; delete next[key]; return next; });
    setNone(false);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const wrong: Record<string, InputError> = {};
    const next: Draft[] = [];
    const cleared: string[] = [];
    for (const r of rows) {
      if (!r.raw.trim()) { if (r.draft) cleared.push(r.key); continue; }
      const parsed = parseInput(products, r.target, r.raw);
      if (!parsed.ok) { wrong[r.key] = parsed.error; continue; }
      next.push({ ...r.target, id: r.key, rule: r.rule, before: readValue(products, r.target)!, after: parsed.value });
    }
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
    <>
      {back}
      <div className="page-head"><h1>{t.c.fixTitle(p.name)}</h1>{rows.length > 0 && <p>{t.c.fixIntro}</p>}</div>
      {rows.length === 0 ? (
        <section className="card"><p>{t.c.nothing}</p></section>
      ) : (
        <form className="card fix" onSubmit={submit} noValidate>
          {rows.map(({ rule, target, key, raw, tip }) => {
            const v = p.variants.find((x) => x.id === target.variantId);
            const long = target.field === "description" || target.field === "meta_description";
            const common = {
              id: key, value: raw, placeholder: t.c.hint[target.field], autoComplete: "off",
              "aria-invalid": !!errors[key], "aria-describedby": `${key}-e`,
              onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(key, e.target.value),
            };
            return (
              <div className="fix-row" key={key}>
                <div className="fix-what">
                  <StatusTag status={severityOf(rule, policy)} />
                  <b>{t.rules[rule].title}</b>
                  <p>{v && `${t.c.option(v.label)} · `}{t.c.now}: <strong>{fieldValue(target.field, readValue(products, target)!, t, lang)}</strong></p>
                </div>
                <div className="fix-input">
                  <label htmlFor={key}>{t.c.label[target.field]}{unitOf(target.field)}</label>
                  {long ? <textarea rows={target.field === "description" ? 4 : 3} {...common} />
                    : <input type="text" inputMode={target.field === "price" || target.field === "weight" ? "decimal" : target.field === "images" ? "url" : "text"} {...common} />}
                  <p id={`${key}-e`} className="err" role="alert">{errors[key] && t.c.error[errors[key]]}</p>
                  {tip && raw !== tip.value && (
                    <div className="tip">
                      <button type="button" className="btn ghost" onClick={() => change(key, tip.value)}>{t.c.useSuggestion(tip.basis === "description" ? "" : fieldValue(target.field, tip.value, t, lang)).trim()}</button>
                      <small>{tip.basis === "median" ? t.c.basis.median(tip.count) : t.c.basis[tip.basis]}</small>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div className="fix-end">
            <p className="err" role="alert">{none && t.c.fillOne}</p>
            <button type="submit" className="btn primary" disabled={busy}>{t.c.toCompare}</button>
            <p className="help">{t.c.notYet}</p>
          </div>
        </form>
      )}
    </>
  );
}
