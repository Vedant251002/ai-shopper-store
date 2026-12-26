"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { addToCart, readChat, resetChat, useChat, writeChat, type ChatCard, type ChatCompare, type ChatMessage } from "@/lib/client-store";
import { formatMoney, shortMoney } from "@/lib/money";

const STARTERS = [
  "Noise-cancelling headphones under $100",
  "A birthday gift for my dad under $50",
  "Waterproof running shoes in size 9",
  "Something for a 6 year old",
  "A non-stick pan that's dishwasher safe",
  "Vegan moisturizer for sensitive skin",
];

function AddButton({ card }: { card: ChatCard }) {
  const [added, setAdded] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        addToCart(card.variantId, 1);
        setAdded(true);
        setTimeout(() => setAdded(false), 1800);
      }}
      className={`btn !px-3 !py-1.5 text-xs ${added ? "bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/50" : "bg-gradient-to-r from-emerald-500 to-cyan-500 font-semibold text-slate-950 hover:brightness-110"}`}
    >
      {added ? "Added ✓" : "Add to cart"}
    </button>
  );
}

function ProductCards({ cards, wide }: { cards: ChatCard[]; wide: boolean }) {
  return (
    <div className={`mt-3 grid gap-3 ${wide ? "sm:grid-cols-2 xl:grid-cols-3" : ""}`}>
      {cards.map((c, i) => (
        <div key={c.variantId} className="animate-rise overflow-hidden rounded-xl border border-white/10 bg-black/30 transition hover:border-emerald-400/40" style={{ animationDelay: `${i * 80}ms` }}>
          <div className={wide ? "" : "flex gap-3 p-3"}>
            <Link href={`/product/${c.slug}`} className={wide ? "block" : "shrink-0"}>
              <img src={c.image} alt={c.name} className={wide ? "aspect-[4/3] w-full object-cover" : "h-20 w-20 rounded-lg object-cover"} />
            </Link>
            <div className={wide ? "space-y-2 p-3" : "min-w-0 flex-1 space-y-1"}>
              <div className="flex items-start justify-between gap-2">
                <Link href={`/product/${c.slug}`} className="text-sm font-medium leading-snug text-white hover:text-emerald-200">
                  {c.name}
                </Link>
                <span className="shrink-0 text-sm font-semibold text-emerald-300">{shortMoney(c.priceCents)}</span>
              </div>
              <p className="text-[11px] text-slate-400">
                {c.variantLabel ? `${c.variantLabel} · ` : ""}<span className="text-amber-300">★</span> {c.rating.toFixed(1)}
              </p>
              <p className="text-xs leading-relaxed text-slate-300">{c.reason}</p>
              <div className="flex items-center gap-2 pt-1">
                <AddButton card={c} />
                <Link href={`/product/${c.slug}`} className="text-xs text-slate-400 hover:text-white">
                  Details →
                </Link>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CompareTable({ compare }: { compare: ChatCompare }) {
  // Long text rows read better on the full comparison page.
  const rows = compare.rows.filter((r) => !["material", "care", "keyIngredients", "connectivity", "processor", "power", "skills", "warranty", "fit"].includes(r.key)).slice(0, 9);
  return (
    <div className="mt-3 overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full text-xs">
        <thead>
          <tr>
            <th className="px-2.5 py-2 text-left font-medium text-slate-400" />
            {compare.products.map((p) => (
              <th key={p.slug} className="px-2.5 py-2 text-left font-medium text-white">
                {p.name.split(" ").slice(0, 2).join(" ")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-white/5">
              <td className="whitespace-nowrap px-2.5 py-1.5 text-slate-400">{r.label}</td>
              {r.values.map((v, i) => (
                <td key={i} className={`px-2.5 py-1.5 ${r.best === i ? "font-semibold text-emerald-300" : "text-slate-200"}`}>
                  {v}
                  {r.best === i && " ✓"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const STATUS_COLOR: Record<string, string> = {
  Paid: "bg-sky-500/15 text-sky-200",
  Packed: "bg-violet-500/15 text-violet-200",
  Shipped: "bg-cyan-500/15 text-cyan-200",
  Delivered: "bg-emerald-500/15 text-emerald-200",
  Cancelled: "bg-rose-500/15 text-rose-200",
};

function Bubble({ m, wide }: { m: ChatMessage; wide: boolean }) {
  if (m.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2.5 text-sm font-medium text-slate-950 shadow-[0_0_24px_-8px] shadow-emerald-400/70">{m.text}</p>
      </div>
    );
  }
  return (
    <div className="flex gap-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg logo-glow text-xs">✦</span>
      <div className="min-w-0 flex-1">
        <p className="rounded-2xl rounded-tl-md border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm leading-relaxed text-slate-100">{m.text}</p>
        {m.order && (
          <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-white">{m.order.number}</span>
              <span className={`pill ${STATUS_COLOR[m.order.status] ?? ""}`}>{m.order.status}</span>
            </div>
            <ul className="mt-2 space-y-0.5 text-slate-400">
              {m.order.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
            <p className="mt-2 text-slate-300">Total {formatMoney(m.order.totalCents)}</p>
          </div>
        )}
        {m.compare && <CompareTable compare={m.compare} />}
        {m.cards && m.cards.length > 0 && <ProductCards cards={m.cards} wide={wide} />}
      </div>
    </div>
  );
}

export function ChatPanel({ variant = "page", onClose, initial }: { variant?: "page" | "widget"; onClose?: () => void; initial?: string }) {
  const chat = useChat();
  const router = useRouter();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const wide = variant === "page";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chat.messages.length, busy]);

  const sentInitial = useRef(false);
  useEffect(() => {
    if (initial && !sentInitial.current) {
      sentInitial.current = true;
      router.replace("/assistant");
      void send(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    const last = [...readChat().messages].reverse().find((m) => m.compare);
    if (/^open full comparison$/i.test(message) && last?.compare) {
      router.push(`/compare?items=${last.compare.products.map((p) => p.slug).join(",")}`);
      onClose?.();
      return;
    }
    setError(null);
    setInput("");
    const before = readChat();
    writeChat({ ...before, messages: [...before.messages, { role: "user", text: message }] });
    setBusy(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, sessionId: before.sessionId, context: before.context }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      const now = readChat();
      writeChat({
        sessionId: data.sessionId,
        context: data.context,
        messages: [...now.messages, { role: "assistant", text: data.reply, cards: data.cards, chips: data.chips, compare: data.compare, order: data.order }],
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const lastAssistant = [...chat.messages].reverse().find((m) => m.role === "assistant");
  const chips = chat.messages.length === 0 ? STARTERS : (lastAssistant?.chips ?? []);

  return (
    <div className={`flex h-full flex-col ${wide ? "" : "text-sm"}`}>
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl logo-glow">✦</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight">AI shopper</p>
          <p className="flex items-center gap-1.5 truncate text-[11px] text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Picks only from what&apos;s in stock
          </p>
        </div>
        {chat.messages.length > 0 && (
          <button onClick={() => resetChat()} className="btn-ghost !px-2 !py-1 text-xs" title="Start over">
            ↺ <span className={wide ? "" : "max-sm:hidden"}>New chat</span>
          </button>
        )}
        {variant === "widget" && (
          <>
            <Link href="/assistant" onClick={onClose} className="btn-ghost !px-2 !py-1 text-xs" title="Open full screen">
              ⤢
            </Link>
            <button onClick={onClose} className="btn-ghost !px-2 !py-1" aria-label="Close chat">
              ✕
            </button>
          </>
        )}
      </div>

      <div className={`flex-1 space-y-4 overflow-y-auto px-4 py-4 ${wide ? "md:px-6" : ""}`}>
        {chat.messages.length === 0 && (
          <div className="animate-rise space-y-3 py-4 text-center">
            <div className="mx-auto flex h-14 w-14 animate-float items-center justify-center rounded-2xl logo-glow text-2xl">✦</div>
            <p className="text-lg font-semibold">
              Tell me what you need. <span className="glow-text">I&apos;ll find it.</span>
            </p>
            <p className="mx-auto max-w-md text-sm text-slate-400">
              Describe it in your own words: what it&apos;s for, who it&apos;s for, your size, colour and budget. I compare specs, prices and stock across clothing, electronics, home, beauty, sports and toys, and recommend the best match.
            </p>
          </div>
        )}
        {chat.messages.map((m, i) => (
          <div key={i} className="animate-rise">
            <Bubble m={m} wide={wide} />
          </div>
        ))}
        {busy && (
          <div className="flex gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg logo-glow text-xs">✦</span>
            <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3">
              {[0, 1, 2].map((d) => (
                <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-300" style={{ animationDelay: `${d * 120}ms` }} />
              ))}
            </div>
          </div>
        )}
        {error && <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}
        <div ref={endRef} />
      </div>

      <div className="border-t border-white/10 p-3">
        {chips.length > 0 && !busy && (
          <div className={`mb-2.5 flex gap-2 ${wide ? "flex-wrap" : "overflow-x-auto pb-1"}`}>
            {chips.map((c) => (
              <button key={c} onClick={() => send(c)} className="chip shrink-0">
                {c}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. a gift for my mom under $60"
            maxLength={500}
            className="input !py-2.5"
            aria-label="Message the AI shopper"
          />
          <button type="submit" disabled={busy || !input.trim()} className="btn-primary !px-4" aria-label="Send">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </form>
      </div>
    </div>
  );
}
