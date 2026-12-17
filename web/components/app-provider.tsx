"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { type Applied, applyDraft, applyEdit, type Draft, type Edit, type Failure } from "@/lib/changes";
import { DEMO_PRODUCTS } from "@/lib/demo-catalog";
import { DICT, LANG_COOKIE, type Lang } from "@/lib/i18n";
import { runChecks, worstByProduct } from "@/lib/rules";

export type CheckJob = { at: number; total: number; flagged: number };
export type Outcome = { saved: number; failed: number };
export type DemoCase = "ok" | "conflict" | "busy";
/** 이 브라우저에 저장하는 전부. 5단계에서 서버 DB로 옮긴다. */
type Db = { jobs: CheckJob[]; edits: Edit[]; drafts: Draft[]; log: Applied[] };

const STORE_KEY = "cc_demo_v2";
const PAGE = 10;
const EMPTY: Db = { jobs: [], edits: [], drafts: [], log: [] };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const list = <X,>(v: unknown): X[] => (Array.isArray(v) ? v : []);

function load(): Db {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") ?? {};
    return { jobs: list(raw.jobs), edits: list(raw.edits), drafts: list(raw.drafts), log: list(raw.log) };
  } catch {
    return EMPTY; // 저장소가 막힌 브라우저(iframe 등)에서도 화면은 열려야 한다.
  }
}
function save(db: Db) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  } catch {}
}
const build = (edits: Edit[]) => edits.reduce(applyEdit, DEMO_PRODUCTS);

/** 시험용: 다른 직원이 먼저 값을 바꾼 상황 */
function coworkerEdit(d: Draft): Edit {
  const value = { images: 1, description: "<p>Updated by a coworker.</p>", sku: `${d.before}-B`, price: 12.5, weight: 0.75, meta_description: "Updated by a coworker." }[d.field];
  return { productId: d.productId, variantId: d.variantId, field: d.field, value };
}

function useAppState(initialLang: Lang) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [db, setDb] = useState<Db>(EMPTY);
  const dbRef = useRef<Db>(EMPTY);
  const [scan, setScan] = useState({ state: "idle" as "idle" | "running" | "done", read: 0, seen: false });
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const running = useRef(false);
  const t = DICT[lang];

  const commit = useCallback((fn: (d: Db) => Db) => {
    dbRef.current = fn(dbRef.current);
    save(dbRef.current);
    setDb(dbRef.current);
  }, []);
  const products = useMemo(() => build(db.edits), [db.edits]);
  const result = useMemo(() => (scan.seen ? runChecks(products) : null), [scan.seen, products]);

  const notify = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const check = useCallback(async () => {
    if (running.current) return null;
    running.current = true;
    const total = DEMO_PRODUCTS.length;
    setScan((s) => ({ ...s, state: "running", read: 0 }));
    // 실제 연결(6단계) 때 상품을 한 쪽씩 읽는 흐름과 같은 모양.
    for (let read = 0; read < total; read += PAGE) {
      await wait(260);
      setScan((s) => ({ ...s, read: Math.min(read + PAGE, total) }));
    }
    await wait(200);
    const flagged = worstByProduct(runChecks(build(dbRef.current.edits)).issues).size;
    commit((d) => ({ ...d, jobs: [{ at: Date.now(), total, flagged }, ...d.jobs].slice(0, 5) }));
    setScan({ state: "done", read: total, seen: true });
    running.current = false;
    return flagged;
  }, [commit]);

  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    queueMicrotask(() => {
      commit(load);
      if (dbRef.current.jobs.length === 0) void check();
      else setScan({ state: "done", read: DEMO_PRODUCTS.length, seen: true });
    });
  }, [check, commit]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next;
    const cross = location.protocol === "https:" ? "; SameSite=None; Secure" : "; SameSite=Lax";
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000${cross}`;
  }, []);

  const reset = useCallback(() => {
    if (running.current) return;
    commit(() => EMPTY);
    setScan({ state: "idle", read: 0, seen: false });
    notify(t.s.resetDone);
    void check();
  }, [check, commit, notify, t]);

  const checkNow = useCallback(async () => {
    const flagged = await check();
    if (flagged !== null) notify(t.o.done(flagged));
  }, [check, notify, t]);

  /** 같은 항목의 수정안은 하나만 둔다. */
  const putDrafts = useCallback((next: Draft[], removeIds: string[] = []) => {
    const ids = new Set([...next.map((d) => d.id), ...removeIds]);
    commit((d) => ({ ...d, drafts: [...d.drafts.filter((x) => !ids.has(x.id)), ...next] }));
  }, [commit]);

  /** 승인한 수정안을 하나씩 반영한다. 실패한 것은 이유와 함께 대기 목록에 남는다. */
  const approve = useCallback(async (ids: string[], demo: DemoCase, onStep: (n: number) => void): Promise<Outcome | null> => {
    if (running.current) return null;
    running.current = true;
    const out: Outcome = { saved: 0, failed: 0 };
    try {
      for (const [n, id] of ids.entries()) {
        await wait(350);
        const d = dbRef.current.drafts.find((x) => x.id === id);
        if (!d) continue;
        if (n === 0 && demo === "conflict") commit((x) => ({ ...x, edits: [...x.edits, coworkerEdit(d)] }));
        const r = n === 0 && demo === "busy" ? { failure: { kind: "busy" } as Failure } : applyDraft(build(dbRef.current.edits), d);
        if ("failure" in r) {
          out.failed++;
          commit((x) => ({ ...x, drafts: x.drafts.map((y) => (y.id === id ? { ...y, failure: r.failure } : y)) }));
        } else {
          out.saved++;
          const { productId, variantId, field, rule, before, after } = d;
          commit((x) => ({
            ...x,
            edits: [...x.edits, { productId, variantId, field, value: after }],
            drafts: x.drafts.filter((y) => y.id !== id),
            log: [{ id: `${id}@${Date.now()}`, productId, variantId, field, rule, before, after, at: Date.now() }, ...x.log],
          }));
        }
        onStep(n + 1);
      }
    } finally {
      running.current = false;
    }
    return out;
  }, [commit]);

  const scanView = useMemo(() => ({ state: scan.state, read: scan.read, result }), [scan.state, scan.read, result]);
  return useMemo(
    () => ({ lang, setLang, t, products, scan: scanView, jobs: db.jobs, drafts: db.drafts, log: db.log, checkNow, reset, putDrafts, approve, toast, notify }),
    [lang, setLang, t, products, scanView, db, checkNow, reset, putDrafts, approve, toast, notify],
  );
}

const Ctx = createContext<ReturnType<typeof useAppState> | null>(null);

export function AppProvider({ initialLang, children }: { initialLang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={useAppState(initialLang)}>{children}</Ctx.Provider>;
}
export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}
