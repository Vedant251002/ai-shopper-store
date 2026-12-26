import Link from "next/link";
import { ChatPanel } from "@/components/ChatPanel";

export const metadata = { title: "AI shopper" };

const ABILITIES = [
  ["🎯", "Understands plain words", "Budget, who it's for, what it's for, size, colour and must-have features."],
  ["🛍", "Every department", "Clothing and shoes, electronics, home and kitchen, beauty, sports and outdoors, kids and toys."],
  ["📦", "Only what's in stock", "It never suggests something you can't buy today, in your size, or over your budget."],
  ["⇄", "Side-by-side comparisons", "Ask it to compare any two or three products, on the specs that matter for them."],
  ["🔁", "Remembers the conversation", "Say “cheaper”, “bigger”, “size 10?” or “in black?” to refine."],
  ["🚚", "Order status", "Give your order number and email to check where it is."],
];

const TRY = [
  "Laptop bag that fits 15 inch",
  "Gift for a 10 year old under $40",
  "Sunscreen for the beach",
  "Air fryer for a family",
  "Compare Pebble and Sprint",
];

export const dynamic = "force-dynamic";

export default function AssistantPage({ searchParams }: { searchParams: { q?: string } }) {
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 md:px-6 lg:grid-cols-[1fr_300px]">
      <section className="card flex h-[calc(100vh-11rem)] min-h-[560px] flex-col overflow-hidden">
        <ChatPanel variant="page" initial={searchParams.q?.slice(0, 500)} />
      </section>
      <aside className="space-y-4">
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-300">How it helps</p>
          <ul className="mt-4 space-y-4">
            {ABILITIES.map(([icon, title, text]) => (
              <li key={title} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-sm">{icon}</span>
                <div>
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-xs text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="card space-y-2 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-300">More to try</p>
          <ul className="space-y-1.5">
            {TRY.map((t) => (
              <li key={t}>
                <Link href={`/assistant?q=${encodeURIComponent(t)}`} className="text-sm text-slate-200 hover:text-emerald-200">“{t}” →</Link>
              </li>
            ))}
          </ul>
          <p className="pt-2 text-xs text-slate-400">
            Order status: try <span className="text-slate-200">“where is my order FW-1042”</span> with the demo email <span className="text-slate-200">alex@example.com</span>.
          </p>
        </div>
      </aside>
    </div>
  );
}
