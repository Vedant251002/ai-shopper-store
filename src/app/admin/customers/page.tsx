import { prisma, textContains } from "@/lib/db";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: { q?: string } }) {
  const q = searchParams.q?.trim().slice(0, 80);
  const customers = await prisma.customer.findMany({
    where: q ? { OR: [{ name: textContains(q) }, { email: { contains: q.toLowerCase() } }] } : {},
    include: { orders: { select: { totalCents: true, status: true, createdAt: true } } },
  });
  const rows = customers
    .map((c) => {
      const sold = c.orders.filter((o) => o.status !== "Cancelled");
      return { ...c, spent: sold.reduce((s, o) => s + o.totalCents, 0), count: sold.length, last: c.orders.reduce<Date | null>((m, o) => (!m || o.createdAt > m ? o.createdAt : m), null) };
    })
    .sort((a, b) => b.spent - a.spent);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <p className="text-sm text-slate-400">{rows.length} customers · sorted by total spent</p>
        </div>
        <form><input name="q" defaultValue={q} placeholder="Search name or email" className="input w-64" /></form>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3 font-medium">Customer</th>
              <th className="px-5 py-3 font-medium">Account</th>
              <th className="px-5 py-3 font-medium">Orders</th>
              <th className="px-5 py-3 font-medium">Last order</th>
              <th className="px-5 py-3 text-right font-medium">Total spent</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/30 to-cyan-500/30 text-xs font-semibold">{c.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}</span>
                    <span><span className="block">{c.name}</span><span className="text-xs text-slate-500">{c.email}</span></span>
                  </div>
                </td>
                <td className="px-5 py-3">{c.passwordHash ? <span className="pill bg-emerald-500/15 text-emerald-200">Registered</span> : <span className="pill bg-white/5 text-slate-400">Guest</span>}</td>
                <td className="px-5 py-3">{c.count}</td>
                <td className="px-5 py-3 text-slate-400">{c.last ? c.last.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}</td>
                <td className="px-5 py-3 text-right font-medium">{formatMoney(c.spent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
