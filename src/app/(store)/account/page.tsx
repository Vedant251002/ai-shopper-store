import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { signOut } from "./actions";

export const metadata = { title: "My account" };

const STATUS: Record<string, string> = {
  Paid: "bg-sky-500/15 text-sky-200",
  Packed: "bg-violet-500/15 text-violet-200",
  Shipped: "bg-cyan-500/15 text-cyan-200",
  Delivered: "bg-emerald-500/15 text-emerald-200",
  Cancelled: "bg-rose-500/15 text-rose-200",
  Pending: "bg-amber-500/15 text-amber-200",
};

export default async function AccountPage() {
  const me = await getCurrentCustomer();
  if (!me) redirect("/account/signin");
  const orders = await prisma.order.findMany({
    where: { OR: [{ customerId: me.id }, { email: me.email }] },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
  const spent = orders.filter((o) => o.status !== "Cancelled").reduce((s, o) => s + o.totalCents, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Hi, {me.name.split(" ")[0]}</h1>
          <p className="text-sm text-slate-400">{me.email} · {orders.length} orders · {formatMoney(spent)} spent</p>
        </div>
        <form action={signOut}><button className="btn-outline">Sign out</button></form>
      </div>
      <h2 className="mb-4 font-semibold">Order history</h2>
      {orders.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-400">No orders yet. <Link href="/shop" className="text-emerald-300 hover:underline">Start shopping</Link></div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} href={`/order/${o.number}`} className="card card-hover flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-32">
                <p className="font-medium">{o.number}</p>
                <p className="text-xs text-slate-400">{o.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
              </div>
              <p className="flex-1 truncate text-sm text-slate-300">{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</p>
              <span className={`pill ${STATUS[o.status] ?? ""}`}>{o.status}</span>
              <span className="w-24 text-right font-semibold">{formatMoney(o.totalCents)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
