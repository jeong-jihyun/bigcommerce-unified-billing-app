"use client";

import { useMemo } from "react";
import type { Target, Value } from "@/lib/changes";
import { fieldValue } from "@/lib/present";
import { useApp } from "./app-provider";

/** 수정 작업과 변경 이력이 같은 말로 상품·항목·값을 보여 주게 한다. */
export function useTargetText() {
  const { t, lang, products } = useApp();
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  return {
    name: (x: Target & { name?: string }) => byId.get(x.productId)?.name ?? x.name ?? `#${x.productId}`,
    what: (x: Target) => {
      const v = byId.get(x.productId)?.variants.find((y) => y.id === x.variantId);
      return (v ? `${t.c.option(v.label)} · ` : "") + t.c.label[x.field];
    },
    show: (x: Target, v: Value) => fieldValue(x.field, v, t, lang),
    time: (at: number) => new Intl.DateTimeFormat(lang, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(at),
  };
}
