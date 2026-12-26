/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusButtons } from "@/components/StatusButtons";
import { StatusPill } from "@/components/StatusPill";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { allowedNextStatuses } from "@/lib/orders";
import { changeOrderStatus } from "../../actions";

export const metadata = { title: "Order" };

export default async function OrderDetail({ params, searchParams }: { params: { id: string }; searchParams: { error?: string; saved?: string } }) {
  const order = await prisma.order.findUnique({
    where: { id: Number(params.id) || 0 },
    include: {
      items: { include: { variant: true } },
      events: { orderBy: { createdAt: "asc" } },
      customer: { select: { id: true, passwordHash: true } },
      chatSession: { include: { messages: { orderBy: { createdAt: "asc" }, take: 12 } } },
    },
  });
  if (!order) notFound();
  const fmt = (d: Date) => d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/orders" className="text-xs text-slate-400 hover:text-white">← All orders</Link>
          <h1 className="mt-1 flex items-center gap-3 text-2xl font-semibold tracking-tight">
            {order.number} <StatusPill status={order.status} />
          </h1>
          <p className="text-sm text-slate-400">Placed {fmt(order.createdAt)} · {order.paymentMethod === "demo" ? "Demo payment" : order.paymentMethod} {order.paymentRef ? `(${order.paymentRef})` : ""}</p>
        </div>
      </div>
      {searchParams.error && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{searchParams.error}</p>}
      {searchParams.saved && <p className="rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">Order updated.</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Items</h2>
            <ul className="divide-y divide-white/5 text-sm">
              {order.items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-3">
                  <img src={i.variant.image} alt="" className="h-12 w-12 rounded-lg border border-white/10 object-cover" />
                  <span className="flex-1">
                    <Link href={`/admin/products/${i.productId}`} className="hover:text-emerald-200">{i.name}</Link>
                    <span className="block text-xs text-slate-400">{i.variantLabel} · {formatMoney(i.unitPriceCents)} × {i.quantity}</span>
                  </span>
                  <span className="font-medium">{formatMoney(i.unitPriceCents * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm">
              <div className="flex justify-between text-slate-400"><span>Subtotal</span><span>{formatMoney(order.subtotalCents)}</span></div>
              {order.discountCents > 0 && <div className="flex justify-between text-emerald-300"><span>Discount {order.discountCode}</span><span>−{formatMoney(order.discountCents)}</span></div>}
              <div className="flex justify-between text-slate-400"><span>Shipping</span><span>{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</span></div>
              <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{formatMoney(order.totalCents)}</span></div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Update status</h2>
            <StatusButtons orderId={order.id} next={allowedNextStatuses(order.status)} action={changeOrderStatus} />
          </section>

          {order.chatSession && (
            <section className="card p-5">
              <h2 className="mb-1 font-semibold">✦ This order came from an AI-shopper chat</h2>
              <p className="mb-4 text-xs text-slate-400">The conversation that led to this order.</p>
              <ul className="space-y-2 text-sm">
                {order.chatSession.messages.map((m) => (
                  <li key={m.id} className={m.role === "user" ? "text-right" : ""}>
                    <span className={`inline-block max-w-[85%] rounded-2xl px-3 py-2 text-left ${m.role === "user" ? "bg-emerald-500/20 text-emerald-50" : "bg-white/[0.05] text-slate-200"}`}>{m.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="card space-y-1 p-5 text-sm">
            <h2 className="mb-2 font-semibold">Customer</h2>
            <p>{order.name}</p>
            <p className="text-slate-400">{order.email}</p>
            {order.phone && <p className="text-slate-400">{order.phone}</p>}
            <p className="pt-1 text-xs text-slate-500">{order.customer?.passwordHash ? "Has an account" : "Guest checkout"}</p>
            <h3 className="pt-3 text-xs uppercase tracking-wider text-slate-500">Ship to</h3>
            <p className="text-slate-300">{order.address1}{order.address2 ? `, ${order.address2}` : ""}<br />{order.city}, {order.state} {order.zip}<br />{order.country}</p>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Timeline</h2>
            <ol className="relative space-y-4 border-l border-white/10 pl-5">
              {order.events.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[26px] top-1 h-3 w-3 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 shadow-[0_0_10px] shadow-emerald-400/60" />
                  <p className="text-sm font-medium">{e.status}</p>
                  {e.note && <p className="text-xs text-slate-400">{e.note}</p>}
                  <p className="text-[11px] text-slate-500">{fmt(e.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
