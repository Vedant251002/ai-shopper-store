import { ChatPanel } from "@/components/ChatPanel";

export const metadata = { title: "AI shopper" };

const ABILITIES = [
  ["🎯", "Understands plain words", "Budget, activity, who it's for, how long drinks should stay cold or hot."],
  ["📦", "Only what's in stock", "It never suggests something you can't buy today or that's over your budget."],
  ["⇄", "Side-by-side comparisons", "Ask it to compare any two or three products."],
  ["🔁", "Remembers the conversation", "Say “cheaper”, “bigger” or “in pink?” to refine."],
  ["🚚", "Order status", "Give your order number and email to check where it is."],
];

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
        <div className="card p-5 text-xs text-slate-400">
          Try: <span className="text-slate-200">“where is my order TB-1042”</span> with the demo email <span className="text-slate-200">alex@example.com</span>.
        </div>
      </aside>
    </div>
  );
}
