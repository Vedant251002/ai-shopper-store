import { prisma } from "@/lib/db";

export const metadata = { title: "What shoppers ask" };

const INTENT_LABEL: Record<string, string> = {
  recommend: "Product recommendations",
  followup: "Follow-ups (cheaper, bigger, colour)",
  compare: "Comparisons",
  product: "Questions about a product",
  policy: "Shipping, returns & warranty",
  order: "Order status",
  no_match: "Nothing in stock matched",
  unknown: "Couldn't understand",
  greeting: "Greetings",
  thanks: "Thanks",
};

function normalize(s: string) {
  return s.toLowerCase().replace(/[?!.]+$/g, "").replace(/\s+/g, " ").trim();
}

export default async function QuestionsPage() {
  const since = new Date(Date.now() - 30 * 86400000);
  const msgs = await prisma.chatMessage.findMany({ where: { role: "user", createdAt: { gte: since } }, select: { text: true, intent: true, answered: true, createdAt: true } });
  const groups = new Map<string, { text: string; count: number; answered: boolean; intent: string | null; last: Date }>();
  for (const m of msgs) {
    const k = normalize(m.text);
    const g = groups.get(k) ?? { text: m.text, count: 0, answered: m.answered, intent: m.intent, last: m.createdAt };
    g.count++;
    if (m.createdAt > g.last) g.last = m.createdAt;
    groups.set(k, g);
  }
  const all = [...groups.values()].sort((a, b) => b.count - a.count);
  const top = all.filter((g) => g.answered).slice(0, 12);
  const missed = all.filter((g) => !g.answered).slice(0, 12);
  const intents = new Map<string, number>();
  for (const m of msgs) intents.set(m.intent ?? "unknown", (intents.get(m.intent ?? "unknown") ?? 0) + 1);
  const intentRows = [...intents.entries()].sort((a, b) => b[1] - a[1]);
  const maxIntent = Math.max(1, ...intentRows.map((r) => r[1]));
  const answeredRate = msgs.length ? msgs.filter((m) => m.answered).length / msgs.length : 0;

  const recent = await prisma.chatSession.findMany({
    where: { messages: { some: {} } },
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { messages: { orderBy: { createdAt: "asc" } }, _count: { select: { orders: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">What shoppers ask</h1>
        <p className="text-sm text-slate-400">Everything customers asked the AI shopper in the last 30 days — a direct line to what they want.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5"><p className="text-xs uppercase tracking-wider text-slate-400">Questions asked</p><p className="mt-2 text-3xl font-semibold">{msgs.length}</p></div>
        <div className="card p-5"><p className="text-xs uppercase tracking-wider text-slate-400">Answered with a match</p><p className="mt-2 text-3xl font-semibold glow-text">{(answeredRate * 100).toFixed(0)}%</p></div>
        <div className="card p-5"><p className="text-xs uppercase tracking-wider text-slate-400">Couldn&apos;t answer</p><p className="mt-2 text-3xl font-semibold text-amber-300">{msgs.filter((m) => !m.answered).length}</p></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Top questions</h2>
          <ol className="space-y-2 text-sm">
            {top.map((g, i) => (
              <li key={g.text} className="flex items-center gap-3 rounded-lg bg-white/[0.03] px-3 py-2">
                <span className="w-5 text-xs text-slate-500">{i + 1}</span>
                <span className="flex-1">“{g.text}”</span>
                <span className="pill bg-emerald-500/15 text-emerald-200">{g.count}×</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="card p-5">
          <h2 className="mb-1 font-semibold">Questions it couldn&apos;t answer</h2>
          <p className="mb-4 text-xs text-slate-400">Ideas for new products, stock or store policies.</p>
          {missed.length === 0 ? <p className="text-sm text-slate-400">Nothing yet — every question found an answer.</p> : (
            <ol className="space-y-2 text-sm">
              {missed.map((g) => (
                <li key={g.text} className="flex items-center gap-3 rounded-lg bg-amber-400/[0.05] px-3 py-2 ring-1 ring-amber-400/10">
                  <span className="flex-1">“{g.text}”</span>
                  <span className="text-[11px] text-slate-500">{g.intent === "no_match" ? "nothing in stock fits" : /\b(sell|carry|stock|have)\b/i.test(g.text) ? "not in our range" : "not understood"}</span>
                  <span className="pill bg-amber-500/15 text-amber-200">{g.count}×</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="card p-5">
        <h2 className="mb-4 font-semibold">What people use it for</h2>
        <ul className="space-y-2.5">
          {intentRows.map(([intent, n]) => (
            <li key={intent} className="grid grid-cols-[200px_1fr_40px] items-center gap-3 text-sm">
              <span className="truncate text-slate-300">{INTENT_LABEL[intent] ?? intent}</span>
              <span className="h-2 overflow-hidden rounded-full bg-white/[0.06]"><span className={`block h-full rounded-full ${intent === "unknown" || intent === "no_match" ? "bg-amber-400/80" : "bg-gradient-to-r from-emerald-500 to-cyan-400"}`} style={{ width: `${(n / maxIntent) * 100}%` }} /></span>
              <span className="text-right text-slate-400">{n}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-5">
        <h2 className="mb-4 font-semibold">Latest conversations</h2>
        <div className="space-y-2">
          {recent.map((s) => (
            <details key={s.id} className="rounded-xl bg-white/[0.03] px-4 py-3">
              <summary className="flex cursor-pointer items-center gap-3 text-sm">
                <span className="flex-1 truncate">“{s.messages.find((m) => m.role === "user")?.text}”</span>
                {s._count.orders > 0 && <span className="pill bg-emerald-500/15 text-emerald-200">Led to order</span>}
                <span className="text-xs text-slate-500">{s.messages.length} messages · {s.createdAt.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
              </summary>
              <ul className="mt-3 space-y-2 text-sm">
                {s.messages.map((m) => (
                  <li key={m.id} className={m.role === "user" ? "text-right" : ""}>
                    <span className={`inline-block max-w-[85%] rounded-2xl px-3 py-2 text-left ${m.role === "user" ? "bg-emerald-500/20" : "bg-white/[0.05] text-slate-300"}`}>{m.text}</span>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
