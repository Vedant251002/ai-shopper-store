"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useState } from "react";
import { removeFromCart, setCartQuantity, useCart } from "@/lib/client-store";
import { formatMoney } from "@/lib/money";
import { TotalsBlock } from "./OrderSummary";
import { readCode, saveCode, useQuote } from "./useQuote";

export function CartView() {
  const items = useCart();
  const [code, setCode] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const c = readCode();
    setCode(c);
    setCodeInput(c ?? "");
    setReady(true);
  }, []);
  const { quote, loading } = useQuote(items, code);

  if (ready && items.length === 0) {
    return (
      <div className="card mx-auto max-w-xl p-10 text-center">
        <p className="text-4xl">🧺</p>
        <p className="mt-3 text-lg font-medium">Your cart is empty</p>
        <p className="mt-1 text-sm text-slate-400">Browse the shop, or tell the AI shopper what you need.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/shop" className="btn-outline">Browse the shop</Link>
          <Link href="/assistant" className="btn-primary">✦ Ask the AI shopper</Link>
        </div>
      </div>
    );
  }
  const hasProblem = quote?.lines.some((l) => l.problem);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="card h-fit divide-y divide-white/5">
        {(quote?.lines ?? []).map((l) => (
          <div key={l.variantId} className="flex gap-4 p-4">
            <Link href={`/product/${l.slug}`} className="shrink-0"><img src={l.image} alt={l.name} className="h-24 w-24 rounded-xl border border-white/10 object-cover" /></Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex justify-between gap-3">
                <Link href={`/product/${l.slug}`} className="font-medium hover:text-emerald-200">{l.name}</Link>
                <span className="font-semibold">{formatMoney(l.unitPriceCents * l.quantity)}</span>
              </div>
              <p className="text-xs text-slate-400">{l.variantLabel} · {formatMoney(l.unitPriceCents)} each</p>
              {l.problem && <p className="text-xs font-medium text-amber-300">{l.problem}{l.stock > 0 ? " — please lower the quantity" : " — please remove it"}</p>}
              <div className="mt-auto flex items-center gap-3 pt-2">
                <div className="flex items-center rounded-lg border border-white/15 text-sm">
                  <button className="px-2.5 py-1 text-slate-300 hover:text-white" onClick={() => setCartQuantity(l.variantId, l.quantity - 1)} aria-label={`Decrease ${l.name}`}>−</button>
                  <span className="w-7 text-center">{l.quantity}</span>
                  <button className="px-2.5 py-1 text-slate-300 hover:text-white" onClick={() => setCartQuantity(l.variantId, l.quantity + 1)} aria-label={`Increase ${l.name}`}>+</button>
                </div>
                <button className="text-xs text-slate-500 hover:text-rose-300" onClick={() => removeFromCart(l.variantId)}>Remove</button>
              </div>
            </div>
          </div>
        ))}
        {!quote && <p className="p-6 text-sm text-slate-400">Loading your cart…</p>}
      </div>
      <aside className="card h-fit space-y-5 p-5 lg:sticky lg:top-24">
        <h2 className="font-semibold">Order summary</h2>
        <form
          className="space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            const c = codeInput.trim().toUpperCase() || null;
            setCode(c);
            saveCode(c);
          }}
        >
          <label className="label" htmlFor="code">Discount code</label>
          <div className="flex gap-2">
            <input id="code" className="input uppercase" value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="WELCOME10" />
            <button className="btn-outline">Apply</button>
          </div>
          {quote?.totals.discountError && <p className="text-xs text-rose-300">{quote.totals.discountError}</p>}
          {quote?.totals.discountLabel && <p className="text-xs text-emerald-300">✓ {quote.totals.discountLabel}</p>}
        </form>
        {quote && <TotalsBlock totals={quote.totals} />}
        <Link
          href="/checkout"
          aria-disabled={hasProblem || loading || !quote?.lines.length}
          className={`btn-primary w-full !py-3 text-base ${hasProblem || !quote?.lines.length ? "pointer-events-none opacity-50" : ""}`}
        >
          Go to checkout
        </Link>
        <p className="text-center text-xs text-slate-500">Try codes WELCOME10, TRAIL5 or FREESHIP.</p>
      </aside>
    </div>
  );
}
