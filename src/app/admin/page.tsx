import Link from "next/link";
import { StatusPill } from "@/components/StatusPill";
import { dashboardData } from "@/lib/analytics";
import { CATEGORY_LABELS } from "@/lib/catalog-config";
import { formatMoney, shortMoney } from "@/lib/money";

export const metadata = { title: "Dashboard" };

function Delta({ now, before }: { now: number; before: number }) {
  if (!before) return null;
  const pct = ((now - before) / before) * 100;
  const up = pct >= 0;
  return <span className={`text-xs font-medium ${up ? "text-emerald-300" : "text-rose-300"}`}>{up ? "▲" : "▼"} {Math.abs(pct).toFixed(0)}% vs previous 30 days</span>;
}

function Kpi({ label, value, sub, accent }: { label: string; value: string; sub?: React.ReactNode; accent?: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-2 text-3xl font-semibold tracking-tight ${accent ?? "text-white"}`}>{value}</p>
      <div className="mt-1 min-h-4">{sub}</div>
    </div>
  );
}

const DONUT = ["#34d399", "#22d3ee", "#a78bfa", "#fbbf24", "#f472b6", "#fb923c"];

export default async function Dashboard() {
  const d = await dashboardData();
  const max = Math.max(1, ...d.byDay.map((x) => x.revenue));
  const niceMax = Math.ceil(max / 10000) * 10000;
  const topMax = Math.max(1, ...d.topProducts.map((p) => p.revenue));
  const catTotal = d.byCategory.reduce((s, c) => s + c.revenue, 0) || 1;
  let offset = 0;
  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Good to see you 👋</h1>
          <p className="text-sm text-slate-400">Here&apos;s how Fernway Market is doing across every department. Figures exclude cancelled orders.</p>
        </div>
        <Link href="/admin/orders" className="btn-outline">View all orders →</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue today" value={formatMoney(d.revenueToday)} sub={<span className="text-xs text-slate-400">{d.ordersToday} orders so far today</span>} />
        <Kpi label="Last 7 days" value={formatMoney(d.revenue7)} sub={<span className="text-xs text-slate-400">{formatMoney(Math.round(d.revenue7 / 7))} per day on average</span>} />
        <Kpi label="Last 30 days" value={formatMoney(d.revenue30)} accent="glow-text" sub={<Delta now={d.revenue30} before={d.revenuePrev30} />} />
        <Kpi label="Average order value" value={formatMoney(d.aov30)} sub={<Delta now={d.aov30} before={d.aovPrev30} />} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <section className="card p-5">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-semibold">Revenue by day</h2>
              <p className="text-xs text-slate-400">Last 30 days · {d.orders30} orders</p>
            </div>
            <Delta now={d.orders30} before={d.ordersPrev30} />
          </div>
          <div className="relative h-64 pl-12">
            {[1, 0.5, 0].map((f) => (
              <div key={f} className="absolute left-12 right-0 border-t border-dashed border-white/[0.07]" style={{ bottom: `${f * 100}%` }}>
                <span className="absolute -left-12 -top-2 w-10 text-right text-[10px] text-slate-500">{shortMoney(Math.round(niceMax * f))}</span>
              </div>
            ))}
            <div className="relative flex h-full items-end gap-[3px]">
              {d.byDay.map((x, i) => (
                <div key={x.key} className="group relative flex h-full flex-1 items-end">
                  <div className="bar-glow w-full rounded-t-md opacity-80 transition group-hover:opacity-100 group-hover:brightness-125" style={{ height: `${Math.max(1.5, (x.revenue / niceMax) * 100)}%`, animationDelay: `${i * 20}ms` }} />
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#0b1222] px-2.5 py-1.5 text-[11px] shadow-xl group-hover:block">
                    <p className="font-medium">{x.date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
                    <p className="text-emerald-300">{formatMoney(x.revenue)} · {x.orders} orders</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex pl-12 text-[10px] text-slate-500">
            {d.byDay.map((x, i) => (
              <span key={x.key} className="flex-1 text-center">{i % 5 === 0 || i === 29 ? x.date.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}</span>
            ))}
          </div>
        </section>

        <section className="card flex flex-col p-5">
          <h2 className="font-semibold">AI shopper</h2>
          <p className="text-xs text-slate-400">Chats that led to an order · last 30 days</p>
          <div className="relative mx-auto my-5 h-40 w-40">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
              <defs>
                <linearGradient id="conv" x1="0" x2="1">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="12" />
              <circle cx="60" cy="60" r={R} fill="none" stroke="url(#conv)" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${d.conversionRate * C} ${C}`} style={{ filter: "drop-shadow(0 0 6px rgba(52,211,153,0.7))" }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-semibold glow-text">{(d.conversionRate * 100).toFixed(1)}%</span>
              <span className="text-[11px] text-slate-400">conversion</span>
            </div>
          </div>
          <dl className="mt-auto grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/[0.04] p-3">
              <dt className="text-[11px] text-slate-400">Conversations</dt>
              <dd className="text-lg font-semibold">{d.chatSessions}</dd>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <dt className="text-[11px] text-slate-400">Led to orders</dt>
              <dd className="text-lg font-semibold">{d.converted}</dd>
            </div>
            <div className="col-span-2 rounded-xl bg-emerald-400/[0.07] p-3 ring-1 ring-emerald-400/20">
              <dt className="text-[11px] text-emerald-200/80">Revenue from AI-assisted orders</dt>
              <dd className="text-lg font-semibold text-emerald-300">{formatMoney(d.aiRevenue30)}</dd>
            </div>
          </dl>
          <Link href="/admin/questions" className="mt-3 text-center text-xs text-emerald-300 hover:underline">See what shoppers ask →</Link>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-1">
          <h2 className="mb-4 font-semibold">Top products · 30 days</h2>
          <ul className="space-y-3.5">
            {d.topProducts.map((p) => (
              <li key={p.name}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="truncate pr-2">{p.name}</span>
                  <span className="shrink-0 text-slate-300">{formatMoney(p.revenue)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 shadow-[0_0_12px] shadow-emerald-400/60" style={{ width: `${(p.revenue / topMax) * 100}%` }} />
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">{p.units} sold</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Sales by category</h2>
          <div className="flex items-center gap-6">
            <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0 -rotate-90">
              <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="16" />
              {d.byCategory.map((c, i) => {
                const len = (c.revenue / catTotal) * C;
                const el = <circle key={c.category} cx="60" cy="60" r={R} fill="none" stroke={DONUT[i % DONUT.length]} strokeWidth="16" strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-offset} style={{ filter: `drop-shadow(0 0 4px ${DONUT[i % DONUT.length]}88)` }} />;
                offset += len;
                return el;
              })}
            </svg>
            <ul className="flex-1 space-y-2.5 text-sm">
              {d.byCategory.map((c, i) => (
                <li key={c.category} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: DONUT[i % DONUT.length] }} />
                  <span className="flex-1 text-slate-300">{CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category}</span>
                  <span className="text-slate-400">{Math.round((c.revenue / catTotal) * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="card p-5 lg:col-span-2 xl:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Low stock</h2>
            <span className="pill bg-amber-500/15 text-amber-200">{d.lowStock.length} sizes &amp; colours</span>
          </div>
          {d.lowStock.length === 0 ? (
            <p className="text-sm text-slate-400">Everything is well stocked.</p>
          ) : (
            <ul className="max-h-64 space-y-2 overflow-y-auto pr-1 text-sm">
              {d.lowStock.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-3 py-2">
                  <Link href={`/admin/products/${v.product.id}`} className="min-w-0 hover:text-emerald-200">
                    <span className="block truncate">{v.product.name}</span>
                    <span className="block text-[11px] text-slate-500">{[v.size, v.color].filter(Boolean).join(" · ")}</span>
                  </Link>
                  <span className={`pill shrink-0 ${v.stock === 0 ? "bg-rose-500/15 text-rose-200" : "bg-amber-500/15 text-amber-200"}`}>{v.stock === 0 ? "Sold out" : `${v.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="font-semibold">Latest orders</h2>
          <Link href="/admin/orders" className="text-xs text-emerald-300 hover:underline">All orders →</Link>
        </div>
        <table className="w-full text-sm">
          <tbody>
            {d.recent.map((o) => (
              <tr key={o.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                <td className="px-5 py-3"><Link href={`/admin/orders/${o.id}`} className="font-medium hover:text-emerald-200">{o.number}</Link></td>
                <td className="px-5 py-3 text-slate-300">{o.name}{o.chatSessionId && <span className="ml-2 text-[11px] text-emerald-300">✦ via AI shopper</span>}</td>
                <td className="hidden px-5 py-3 text-slate-400 sm:table-cell">{o.createdAt.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td>
                <td className="px-5 py-3"><StatusPill status={o.status} /></td>
                <td className="px-5 py-3 text-right font-medium">{formatMoney(o.totalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
