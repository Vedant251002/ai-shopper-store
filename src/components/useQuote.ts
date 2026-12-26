"use client";
import { useEffect, useState } from "react";
import type { CartItem } from "@/lib/client-store";
import type { QuoteLine } from "@/lib/orders";
import type { Totals } from "@/lib/pricing";

export interface Quote {
  lines: QuoteLine[];
  totals: Totals;
}

/** Asks the server to price the cart. The browser never computes totals itself. */
export function useQuote(items: CartItem[], code: string | null) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(items) + "|" + (code ?? "");
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch("/api/cart/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items, code }) })
      .then((r) => r.json())
      .then((q: Quote) => !cancelled && setQuote(q))
      .catch(() => !cancelled && setQuote(null))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { quote, loading };
}

const CODE_KEY = "tb_code";
export function readCode() {
  return typeof window === "undefined" ? null : window.localStorage.getItem(CODE_KEY);
}
export function saveCode(code: string | null) {
  if (code) window.localStorage.setItem(CODE_KEY, code);
  else window.localStorage.removeItem(CODE_KEY);
}
