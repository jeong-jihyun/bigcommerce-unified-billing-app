"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { type Applied, applyDraft, applyEdit, type Draft, type Edit, type Failure, readValue, revert } from "@/lib/changes";
import { DEMO_PRODUCTS } from "@/lib/demo-catalog";
import { DICT, LANG_COOKIE, type Lang } from "@/lib/i18n";
import { fetchProducts, fetchStore, LiveError, type Problem, readEntry, sendDraft, sendDrafts, sendMember, sendPolicy, sendUndo, syncState } from "@/lib/live";
import { NO_POLICY, patchPolicy, type Policy, type PolicyPatch, readPolicy } from "@/lib/policy";
import { setUnits } from "@/lib/present";
import { runChecks, worstByProduct } from "@/lib/rules";
import type { Me, Member, StoreInfo } from "@/lib/store-info";
import type { Product } from "@/lib/types";

export type CheckJob = { at: number; total: number; flagged: number };
export type Outcome = { saved: number; failed: number };
/** boot: 확인 중, welcome: 주소로 바로 연 첫 화면, demo: 예시, live: 실제 쇼핑몰 */
export type Mode = "boot" | "welcome" | "demo" | "live";
export type DemoCase = "ok" | "conflict" | "busy";
/** 이 브라우저에 저장하는 전부. 실제 쇼핑몰의 이력·수정안·설정은 서버가 기준이다. edits 는 예시 상품에만 쓴다. */
type Db = {
  jobs: CheckJob[]; edits: Edit[]; drafts: Draft[]; log: Applied[]; policy: Policy;
  /** 수정안을 서버에 맡긴 뒤로는 서버 것이 기준이다 */
  cloud?: boolean;
};

const DEMO_KEY = "cc_demo_v2";
const DEMO_ON = "cc_demo_on";
const PAGE = 10;
const EMPTY: Db = { jobs: [], edits: [], drafts: [], log: [], policy: NO_POLICY };
const OWNER: Me = { id: "", owner: true, can: true }, STAFF: Me = { id: "", owner: false, can: false };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const list = <X,>(v: unknown): X[] => (Array.isArray(v) ? v : []);

function load(key: string): Db {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "{}") ?? {};
    return { jobs: list(raw.jobs), edits: list(raw.edits), drafts: list(raw.drafts), log: list(raw.log), policy: readPolicy(raw.policy), cloud: raw.cloud === true };
  } catch {
    return EMPTY; // 저장소가 막힌 브라우저(iframe 등)에서도 화면은 열려야 한다.
  }
}
function save(key: string, db: Db) {
  try {
    localStorage.setItem(key, JSON.stringify(db));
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
  const keyRef = useRef(DEMO_KEY);
  const [store, setStore] = useState<StoreInfo | null>(null);
  const [live, setLive] = useState<Product[] | null>(null);
  const isLive = useRef(false);
  const [mode, setMode] = useState<Mode>("boot");
  const [shared, setShared] = useState(false);
  const [me, setMe] = useState<Me>(OWNER);
  const [members, setMembers] = useState<Member[]>([]);
  const policyQueue = useRef<{ tail: Promise<boolean>; waiting: number; saved: Policy }>({ tail: Promise.resolve(true), waiting: 0, saved: NO_POLICY });
  const [problem, setProblem] = useState<Problem | null>(null);
  const [scan, setScan] = useState({ state: "idle" as "idle" | "running" | "done", read: 0, total: 0, seen: false });
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const running = useRef(false);
  const t = DICT[lang];

  const commit = useCallback((fn: (d: Db) => Db) => {
    dbRef.current = fn(dbRef.current);
    save(keyRef.current, dbRef.current);
    setDb(dbRef.current);
  }, []);
  const products = useMemo(() => live ?? build(db.edits), [live, db.edits]);
  const result = useMemo(() => (scan.seen ? runChecks(products, db.policy) : null), [scan.seen, products, db.policy]);

  const notify = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const addJob = useCallback((list: Product[]) => {
    const flagged = worstByProduct(runChecks(list, dbRef.current.policy).issues).size;
    commit((d) => ({ ...d, jobs: [{ at: Date.now(), total: list.length, flagged }, ...d.jobs].slice(0, 5) }));
    return flagged;
  }, [commit]);

  const checkDemo = useCallback(async () => {
    const total = DEMO_PRODUCTS.length;
    setScan((s) => ({ ...s, state: "running", read: 0, total }));
    for (let read = 0; read < total; read += PAGE) {
      await wait(260);
      setScan((s) => ({ ...s, read: Math.min(read + PAGE, total) }));
    }
    await wait(200);
    const flagged = addJob(build(dbRef.current.edits));
    setScan({ state: "done", read: total, total, seen: true });
    return flagged;
  }, [addJob]);

  /** 쇼핑몰의 상품을 처음부터 다시 읽는다. record 가 거짓이면 점검 기록은 남기지 않는다. */
  const checkLive = useCallback(async (record: boolean) => {
    setProblem(null);
    setScan((s) => ({ ...s, state: "running", read: 0 }));
    try {
      const info = await fetchStore();
      setUnits(info.currency, info.weightUnit);
      setStore(info);
      if (keyRef.current === DEMO_KEY) {
        keyRef.current = `cc_store_${info.hash}`;
        commit(() => load(keyRef.current));
      }
      const local = dbRef.current;
      const state = syncState(local.log, local.cloud ? [] : local.drafts).then(
        (s) => {
          // 반영에 실패한 이유는 이 브라우저만 안다. 같은 수정안이면 이어서 보여 준다.
          const was = new Map(local.drafts.map((d) => [d.id, d]));
          const drafts = s.drafts.map((d) => { const w = was.get(d.id); return w?.failure && w.after === d.after && w.before === d.before ? { ...d, failure: w.failure } : d; });
          commit((d) => ({ ...d, log: s.log, drafts, policy: s.policy, cloud: true }));
          policyQueue.current.saved = s.policy;
          setMe(s.me);
          setMembers(s.members);
          setShared(true);
        },
        () => { setShared(false); setMe(STAFF); }, // 못 읽어도 점검은 계속한다. 권한을 모르면 반영은 막는다
      );
      const list = await fetchProducts((read, total) => setScan((s) => ({ ...s, read, total })));
      await state;
      setLive(list);
      const flagged = record || dbRef.current.jobs.length === 0 ? addJob(list) : 0;
      setScan({ state: "done", read: list.length, total: list.length, seen: true });
      return flagged;
    } catch (e) {
      setProblem(e instanceof LiveError && e.problem !== "denied" ? e.problem : "failed");
      setScan((s) => ({ ...s, state: s.seen ? "done" : "idle" }));
      return null;
    }
  }, [addJob, commit]);

  const check = useCallback(async (record = true) => {
    if (running.current) return null;
    running.current = true;
    try {
      return await (isLive.current ? checkLive(record) : checkDemo());
    } finally {
      running.current = false;
    }
  }, [checkDemo, checkLive]);

  const startDemo = useCallback(() => {
    try { sessionStorage.setItem(DEMO_ON, "1"); } catch {}
    setMode("demo");
    commit(() => load(DEMO_KEY));
    if (dbRef.current.jobs.length === 0) void check();
    else setScan({ state: "done", read: DEMO_PRODUCTS.length, total: DEMO_PRODUCTS.length, seen: true });
  }, [check, commit]);

  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    if (window.self !== window.top) document.documentElement.dataset.embed = "";
    queueMicrotask(() => {
      const entry = readEntry();
      isLive.current = entry.live;
      if (entry.live) setMode("live");
      if (entry.problem) return setProblem(entry.problem);
      if (entry.live) return void check(false);
      let demo = false;
      try { demo = sessionStorage.getItem(DEMO_ON) === "1"; } catch {}
      if (demo) startDemo();
      else setMode("welcome");
    });
  }, [check, startDemo]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next;
    const cross = location.protocol === "https:" ? "; SameSite=None; Secure" : "; SameSite=Lax";
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000${cross}`;
  }, []);

  const reset = useCallback(() => {
    if (running.current || isLive.current) return;
    commit(() => EMPTY);
    setMe(OWNER);
    setScan({ state: "idle", read: 0, total: DEMO_PRODUCTS.length, seen: false });
    notify(t.s.resetDone);
    void check();
  }, [check, commit, notify, t]);

  const checkNow = useCallback(async () => {
    const flagged = await check();
    if (flagged !== null) notify(t.o.done(flagged));
  }, [check, notify, t]);

  /** 서버에 저장한다. 실패하면 이유를 알리고 거짓을 돌려준다. */
  const online = useCallback(async (fn: () => Promise<unknown>): Promise<boolean> => {
    try { await fn(); return true; } catch (e) {
      if (e instanceof LiveError && e.problem === "expired") setProblem("expired");
      else notify(e instanceof LiveError && e.problem === "denied" ? t.m.denied : t.m.notSaved);
      return false;
    }
  }, [notify, t]);

  /** 같은 항목의 수정안은 하나만 둔다. */
  const putDrafts = useCallback(async (next: Draft[], removeIds: string[] = []): Promise<boolean> => {
    if (isLive.current && !(await online(() => sendDrafts(next, removeIds)))) return false;
    const ids = new Set([...next.map((d) => d.id), ...removeIds]);
    commit((d) => ({ ...d, drafts: [...d.drafts.filter((x) => !ids.has(x.id)), ...next.map((x) => ({ ...x, by: me.id }))] }));
    return true;
  }, [commit, me.id, online]);

  const changePolicy = useCallback(async (c: PolicyPatch): Promise<boolean> => {
    // 누르는 즉시 화면을 바꾸고 저장은 차례로 한다. 연달아 눌러도 무시되는 것이 없어야 한다.
    const q = policyQueue.current;
    commit((d) => ({ ...d, policy: patchPolicy(d.policy, c) }));
    if (!isLive.current) return true;
    q.waiting++;
    const mine = q.tail.then(async () => {
      const ok = await online(async () => { q.saved = (await sendPolicy(c)).policy; });
      q.waiting--;
      if (!ok || q.waiting === 0) commit((d) => ({ ...d, policy: q.saved })); // 실패하면 서버에 저장된 값으로 돌아간다
      return ok;
    });
    q.tail = mine;
    return mine;
  }, [commit, online]);
  const allowMember = useCallback(async (id: string, can: boolean) => {
    if (await online(() => sendMember(id, can))) setMembers((m) => m.map((x) => (x.id === id ? { ...x, can } : x)));
  }, [online]);
  const viewAs = useCallback((staff: boolean) => { if (!isLive.current) setMe(staff ? STAFF : OWNER); }, []);

  const replaceLive = useCallback((fresh?: Product) => {
    if (fresh) setLive((now) => now && now.map((p) => (p.id === fresh.id ? fresh : p)));
  }, []);

  /** 승인한 수정안을 하나씩 반영한다. 실패한 것은 이유와 함께 대기 목록에 남는다. */
  const approve = useCallback(async (ids: string[], demo: DemoCase, onStep: (n: number) => void): Promise<Outcome | null> => {
    if (running.current) return null;
    running.current = true;
    const out: Outcome = { saved: 0, failed: 0 };
    try {
      for (const [n, id] of ids.entries()) {
        const d = dbRef.current.drafts.find((x) => x.id === id);
        if (!d) continue;
        let failure: Failure | undefined;
        let saved: Product | undefined;
        let entry: Applied | undefined;
        if (isLive.current) {
          try {
            const r = await sendDraft(d);
            failure = r.failure;
            saved = r.product;
            entry = r.entry;
            replaceLive(r.product);
          } catch (e) {
            failure = { kind: e instanceof LiveError && e.problem === "denied" ? "denied" : "busy" };
            if (e instanceof LiveError && e.problem === "expired") setProblem("expired");
          }
        } else {
          await wait(350);
          if (n === 0 && demo === "conflict") commit((x) => ({ ...x, edits: [...x.edits, coworkerEdit(d)] }));
          const r = n === 0 && demo === "busy" ? { failure: { kind: "busy" } as Failure } : applyDraft(build(dbRef.current.edits), d);
          if ("failure" in r) failure = r.failure;
          else saved = r.products.find((p) => p.id === d.productId);
        }
        if (failure) {
          const why = failure;
          out.failed++;
          commit((x) => ({ ...x, drafts: x.drafts.map((y) => (y.id === id ? { ...y, failure: why } : y)) }));
        } else {
          out.saved++;
          const { productId, variantId, field, rule, before, after } = d;
          const stored = field !== "images" && saved ? readValue([saved], d) : undefined;
          commit((x) => ({
            ...x,
            edits: isLive.current ? x.edits : [...x.edits, { productId, variantId, field, value: after }],
            drafts: x.drafts.filter((y) => y.id !== id),
            log: [entry ?? { id: `${id}@${Date.now()}`, productId, variantId, field, rule, before, after: stored ?? after, at: Date.now(), name: saved?.name }, ...x.log],
          }));
        }
        onStep(n + 1);
      }
    } finally {
      running.current = false;
    }
    return out;
  }, [commit, replaceLive]);

  /** 반영한 값 하나를 예전 값으로. 성공하면 null, 못 하면 이유를 돌려준다. */
  const undo = useCallback(async (id: string): Promise<Failure | null> => {
    const a = dbRef.current.log.find((x) => x.id === id);
    if (!a || a.undo || a.undoneAt || running.current) return { kind: "busy" };
    running.current = true;
    const mark = (at: number, entry?: Applied) =>
      commit((x) => ({ ...x, log: [...(entry ? [entry] : []), ...x.log.map((y) => (y.id === id ? { ...y, undoneAt: at } : y))] }));
    try {
      if (isLive.current) {
        const r = await sendUndo(a.id);
        replaceLive(r.product);
        if (r.failure) return r.failure;
        if (r.undoneAt) { mark(r.undoneAt); return { kind: "busy" }; } // 다른 기기에서 먼저 되돌렸다. 화면에 그 시각이 나온다
        if (r.entry) { mark(r.entry.at, r.entry); return null; }
      } else {
        await wait(350);
        const r = revert(build(dbRef.current.edits), a);
        if ("failure" in r) return r.failure;
        const value = a.field === "images" ? readValue(r.products, a)! : a.before;
        commit((x) => ({ ...x, edits: [...x.edits, { productId: a.productId, variantId: a.variantId, field: a.field, value }] }));
      }
      const at = Date.now();
      mark(at, { ...a, id: `${a.id}~undo`, before: a.after, after: a.before, at, undo: true });
      return null;
    } catch (e) {
      if (e instanceof LiveError && e.problem === "expired") setProblem("expired");
      return { kind: e instanceof LiveError && e.problem === "denied" ? "denied" : "busy" };
    } finally {
      running.current = false;
    }
  }, [commit, replaceLive]);

  const scanView = useMemo(() => ({ state: scan.state, read: scan.read, total: scan.total, result }), [scan.state, scan.read, scan.total, result]);
  return useMemo(
    () => ({ lang, setLang, t, mode, startDemo, shared, me, members, policy: db.policy, changePolicy, allowMember, viewAs, products, store, problem, retry: () => void check(false), scan: scanView, jobs: db.jobs, drafts: db.drafts, log: db.log, checkNow, reset, putDrafts, approve, undo, toast, notify }),
    [lang, setLang, t, mode, startDemo, shared, me, members, changePolicy, allowMember, viewAs, products, store, problem, check, scanView, db, checkNow, reset, putDrafts, approve, undo, toast, notify],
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
