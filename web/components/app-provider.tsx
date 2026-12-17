"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DEMO_PRODUCTS } from "@/lib/demo-catalog";
import { DICT, LANG_COOKIE, type Lang } from "@/lib/i18n";
import { runChecks, worstByProduct } from "@/lib/rules";
import type { Product, ScanResult } from "@/lib/types";

export type CheckJob = { at: number; total: number; flagged: number };
type Scan = { state: "idle" | "running" | "done"; read: number; result: ScanResult | null };

const STORE_KEY = "cc_demo_v1";
const PAGE = 10;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function loadJobs(): CheckJob[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((j) => typeof j?.at === "number").slice(0, 5) : [];
  } catch {
    return []; // 저장소가 막힌 브라우저(iframe 등)에서도 화면은 열려야 한다.
  }
}
function saveJobs(jobs: CheckJob[]) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(jobs));
  } catch {}
}

function useAppState(initialLang: Lang) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [products] = useState<Product[]>(DEMO_PRODUCTS);
  const [scan, setScan] = useState<Scan>({ state: "idle", read: 0, result: null });
  const [jobs, setJobs] = useState<CheckJob[]>([]);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const running = useRef(false);
  const t = DICT[lang];

  const notify = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const check = useCallback(async () => {
    if (running.current) return null;
    running.current = true;
    setScan((s) => ({ ...s, state: "running", read: 0 }));
    // 실제 연결(6단계) 때 상품을 한 쪽씩 읽는 흐름과 같은 모양.
    for (let read = 0; read < products.length; read += PAGE) {
      await wait(260);
      setScan((s) => ({ ...s, read: Math.min(read + PAGE, products.length) }));
    }
    await wait(200);
    const result = runChecks(products);
    const flagged = worstByProduct(result.issues).size;
    const next = [{ at: Date.now(), total: products.length, flagged }, ...loadJobs()].slice(0, 5);
    saveJobs(next);
    setJobs(next);
    setScan({ state: "done", read: products.length, result });
    running.current = false;
    return flagged;
  }, [products]);

  const boot = useCallback(async () => {
    const saved = loadJobs();
    if (saved.length === 0) return void (await check());
    setJobs(saved);
    setScan({ state: "done", read: products.length, result: runChecks(products) });
  }, [check, products]);

  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    queueMicrotask(() => void boot());
  }, [boot]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next;
    const cross = location.protocol === "https:" ? "; SameSite=None; Secure" : "; SameSite=Lax";
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000${cross}`;
  }, []);

  const reset = useCallback(() => {
    if (running.current) return;
    saveJobs([]);
    setJobs([]);
    setScan({ state: "idle", read: 0, result: null });
    notify(t.s.resetDone);
    void check();
  }, [check, notify, t]);

  const checkNow = useCallback(async () => {
    const flagged = await check();
    if (flagged !== null) notify(t.o.done(flagged));
  }, [check, notify, t]);

  return useMemo(
    () => ({ lang, setLang, t, products, scan, jobs, checkNow, reset, toast, notify }),
    [lang, setLang, t, products, scan, jobs, checkNow, reset, toast, notify],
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
