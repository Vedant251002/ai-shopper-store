"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearCart, readChat, useCart } from "@/lib/client-store";
import { formatMoney } from "@/lib/money";
import { TotalsBlock } from "./OrderSummary";
import { readCode, saveCode, useQuote } from "./useQuote";

const FIELDS: { name: string; label: string; autoComplete: string; half?: boolean; optional?: boolean; placeholder?: string }[] = [
  { name: "email", label: "Email", autoComplete: "email", placeholder: "you@example.com" },
  { name: "name", label: "Full name", autoComplete: "name" },
  { name: "phone", label: "Phone (optional)", autoComplete: "tel", optional: true },
  { name: "address1", label: "Street address", autoComplete: "address-line1" },
  { name: "address2", label: "Apartment, suite (optional)", autoComplete: "address-line2", optional: true },
  { name: "city", label: "City", autoComplete: "address-level2", half: true },
  { name: "state", label: "State", autoComplete: "address-level1", half: true },
  { name: "zip", label: "ZIP code", autoComplete: "postal-code", half: true },
];

export function CheckoutView({ prefill, signedIn }: { prefill: { email?: string; name?: string }; signedIn: boolean }) {
  const router = useRouter();
  const items = useCart();
  const [code, setCode] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState<Record<string, string>>({ email: prefill.email ?? "", name: prefill.name ?? "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  useEffect(() => setCode(readCode()), []);
  const { quote } = useQuote(items, code);

  if (quote && quote.lines.length === 0 && !placing) {
    return (
      <div className="card mx-auto max-w-xl p-10 text-center">
        <p className="text-lg font-medium">Your cart is empty.</p>
        <Link href="/shop" className="btn-primary mt-5">Browse the shop</Link>
      </div>
    );
  }

  function validateStep1() {
    const errs: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email ?? "")) errs.email = "Please enter a valid email address.";
    if ((form.name ?? "").trim().length < 2) errs.name = "Please enter your full name.";
    if ((form.address1 ?? "").trim().length < 3) errs.address1 = "Please enter your street address.";
    if ((form.city ?? "").trim().length < 2) errs.city = "Please enter your city.";
    if ((form.state ?? "").trim().length < 2) errs.state = "Please enter your state.";
    if (!/^\d{5}(-\d{4})?$/.test((form.zip ?? "").trim())) errs.zip = "Please enter a 5-digit ZIP code.";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function placeOrder() {
    setPlacing(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, customer: form, discountCode: code, chatSessionId: readChat().sessionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fields) {
          setFieldErrors(data.fields);
          setStep(1);
        }
        throw new Error(data.error || "We couldn't place your order.");
      }
      clearCart();
      saveCode(null);
      router.push(`/order/${data.number}?t=${data.token}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't place your order.");
      setPlacing(false);
    }
  }

  const problem = quote?.lines.some((l) => l.problem);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        <ol className="flex items-center gap-3 text-sm">
          {["Details & shipping", "Payment"].map((label, i) => (
            <li key={label} className="flex items-center gap-2">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${step > i ? "bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950" : "bg-white/10 text-slate-400"}`}>{i + 1}</span>
              <span className={step > i ? "text-white" : "text-slate-500"}>{label}</span>
              {i === 0 && <span className="mx-1 h-px w-10 bg-white/15" />}
            </li>
          ))}
        </ol>

        {step === 1 ? (
          <form
            className="card space-y-4 p-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (validateStep1()) setStep(2);
            }}
            noValidate
          >
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Contact and shipping address</h2>
              {!signedIn && <Link href="/account/signin?next=/checkout" className="text-xs text-emerald-300 hover:underline">Have an account? Sign in</Link>}
            </div>
            <div className="grid gap-4 sm:grid-cols-6">
              {FIELDS.map((f) => (
                <div key={f.name} className={f.half ? "sm:col-span-2" : "sm:col-span-6"}>
                  <label className="label" htmlFor={f.name}>{f.label}</label>
                  <input
                    id={f.name}
                    name={f.name}
                    autoComplete={f.autoComplete}
                    placeholder={f.placeholder}
                    value={form[f.name] ?? ""}
                    onChange={(e) => {
                      setForm({ ...form, [f.name]: e.target.value });
                      if (fieldErrors[f.name]) setFieldErrors({ ...fieldErrors, [f.name]: "" });
                    }}
                    className={`input ${fieldErrors[f.name] ? "!border-rose-400/70" : ""}`}
                  />
                  {fieldErrors[f.name] && <p className="mt-1 text-xs text-rose-300">{fieldErrors[f.name]}</p>}
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">We ship within the United States. Country: United States.</p>
            <button className="btn-primary w-full !py-3 text-base">Continue to payment</button>
          </form>
        ) : (
          <div className="card space-y-5 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Payment</h2>
              <button className="text-xs text-emerald-300 hover:underline" onClick={() => setStep(1)}>← Edit details</button>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4 text-sm text-slate-300">
              <p className="text-xs uppercase tracking-wider text-slate-500">Shipping to</p>
              <p className="mt-1">{form.name} · {form.email}</p>
              <p className="text-slate-400">{form.address1}{form.address2 ? `, ${form.address2}` : ""}, {form.city}, {form.state} {form.zip}</p>
            </div>
            <div className="relative overflow-hidden rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-400/10 via-transparent to-emerald-400/10 p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-lg">🧪</span>
                <div>
                  <p className="font-semibold text-amber-100">Demo payment — no real card is charged</p>
                  <p className="mt-1 text-sm text-slate-300">This store is a demonstration. Pressing the button below places a real order in the demo store and marks it paid, without taking any payment or card details.</p>
                </div>
              </div>
            </div>
            {error && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p>}
            <button onClick={placeOrder} disabled={placing || !quote || problem} className="btn-primary w-full !py-3.5 text-base">
              {placing ? "Placing your order…" : `Place order · pay ${quote ? formatMoney(quote.totals.totalCents) : ""} (demo)`}
            </button>
            {problem && <p className="text-xs text-amber-300">Some items have changed stock. Please review your cart.</p>}
          </div>
        )}
      </div>

      <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-24">
        <h2 className="font-semibold">Your order</h2>
        <ul className="space-y-3">
          {(quote?.lines ?? []).map((l) => (
            <li key={l.variantId} className="flex items-center gap-3 text-sm">
              <span className="relative">
                <img src={l.image} alt="" className="h-14 w-14 rounded-lg border border-white/10 object-cover" />
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-700 text-[10px]">{l.quantity}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{l.name}</span>
                <span className="block text-xs text-slate-400">{l.variantLabel}</span>
                {l.problem && <span className="block text-xs text-amber-300">{l.problem}</span>}
              </span>
              <span>{formatMoney(l.unitPriceCents * l.quantity)}</span>
            </li>
          ))}
        </ul>
        {quote && <TotalsBlock totals={quote.totals} />}
        <Link href="/cart" className="block text-center text-xs text-slate-400 hover:text-white">Edit cart or discount code</Link>
      </aside>
    </div>
  );
}
