import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { StatusPill } from "@/components/StatusPill";
import { prisma, textContains } from "@/lib/db";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Orders" };
const TABS = ["All", "Paid", "Packed", "Shipped", "Delivered", "Cancelled"];
const PAGE = 25;

export default async function OrdersPage({ searchParams }: { searchParams: { status?: string; q?: string; page?: string } }) {
  const status = TABS.includes(searchParams.status ?? "") && searchParams.status !== "All" ? searchParams.status : undefined;
  const q = searchParams.q?.trim().slice(0, 80);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ number: { contains: q.toUpperCase() } }, { email: { contains: q.toLowerCase() } }, { name: textContains(q) }] } : {}),
  };
  const [orders, total, counts] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, take: PAGE, skip: (page - 1) * PAGE, include: { _count: { select: { items: true } } } }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const countFor = (t: string) => (t === "All" ? counts.reduce((s, c) => s + c._count, 0) : (counts.find((c) => c.status === t)?._count ?? 0));
  const link = (p: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    const merged = { status: searchParams.status, q, page: undefined, ...p };
    for (const [k, v] of Object.entries(merged)) if (v) sp.set(k, v);
    return `/admin/orders?${sp.toString()}`;
  };
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
          <p className="text-sm text-slate-400">{total} orders{status ? ` marked ${status}` : ""}</p>
        </div>
        <form className="flex gap-2">
          {searchParams.status && <input type="hidden" name="status" value={searchParams.status} />}
          <input name="q" defaultValue={q} placeholder="Order number, email or name" className="input w-64" />
          <button className="btn-outline">Search</button>
        </form>
      </div>
      <div className="flex gap-1.5 overflow-x-auto">
        {TABS.map((t) => {
          const on = (status ?? "All") === t;
          return (
            <Link key={t} href={link({ status: t === "All" ? undefined : t })} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm ${on ? "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-400/30" : "text-slate-300 hover:bg-white/[0.06]"}`}>
              {t} <span className="text-xs text-slate-500">{countFor(t)}</span>
            </Link>
          );
        })}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3 font-medium">Order</th>
              <th className="px-5 py-3 font-medium">Customer</th>
              <th className="px-5 py-3 font-medium">Placed</th>
              <th className="px-5 py-3 font-medium">Items</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                <td className="px-5 py-3">
                  <Link href={`/admin/orders/${o.id}`} className="font-medium text-white hover:text-emerald-200">{o.number}</Link>
                  {o.chatSessionId && <span className="ml-2 text-[11px] text-emerald-300" title="Came from an AI-shopper conversation">✦ AI</span>}
                </td>
                <td className="px-5 py-3"><span className="block">{o.name}</span><span className="text-xs text-slate-500">{o.email}</span></td>
                <td className="px-5 py-3 text-slate-400">{o.createdAt.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td>
                <td className="px-5 py-3 text-slate-400">{o._count.items}</td>
                <td className="px-5 py-3"><StatusPill status={o.status} /></td>
                <td className="px-5 py-3 text-right font-medium">{formatMoney(o.totalCents)}</td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400">No orders found.</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-400">
          <span>Page {page} of {pages}</span>
          <div className="flex gap-2">
            {page > 1 && <Link className="btn-outline" href={link({ page: String(page - 1) })}>← Newer</Link>}
            {page < pages && <Link className="btn-outline" href={link({ page: String(page + 1) })}>Older →</Link>}
          </div>
        </div>
      )}
    </div>
  );
}
