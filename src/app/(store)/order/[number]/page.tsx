import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentCustomer } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { checkOrderToken } from "@/lib/session";

export const metadata = { title: "Order confirmed" };

const STEPS = ["Paid", "Packed", "Shipped", "Delivered"];

export default async function OrderPage({ params, searchParams }: { params: { number: string }; searchParams: { t?: string } }) {
  const order = await prisma.order.findUnique({ where: { number: params.number }, include: { items: { include: { variant: true } } } });
  if (!order) notFound();
  const me = await getCurrentCustomer();
  // Only the buyer (signed link) or the signed-in owner can see an order.
  if (!checkOrderToken(order.number, searchParams.t) && !(me && me.id === order.customerId)) notFound();
  const stepIndex = STEPS.indexOf(order.status);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6">
      <div className="card overflow-hidden p-8 text-center">
        <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-72 rounded-full bg-emerald-500/25 blur-3xl" />
        <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full logo-glow text-3xl">✓</div>
        <h1 className="relative mt-5 text-3xl font-semibold tracking-tight">{order.status === "Cancelled" ? "Order cancelled" : "Thank you for your order!"}</h1>
        <p className="relative mt-2 text-slate-300">
          Order number <span className="font-semibold text-emerald-300">{order.number}</span>
        </p>
        <p className="relative mt-1 text-sm text-slate-400">A confirmation would be sent to {order.email}. Keep your order number to check its status with the AI shopper.</p>
        {order.status !== "Cancelled" && (
          <div className="relative mx-auto mt-8 flex max-w-md items-center">
            {STEPS.map((s, i) => (
              <div key={s} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center gap-1.5">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${i <= stepIndex ? "bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950" : "bg-white/10 text-slate-500"}`}>{i + 1}</span>
                  <span className={`text-[11px] ${i <= stepIndex ? "text-slate-200" : "text-slate-500"}`}>{s}</span>
                </div>
                {i < STEPS.length - 1 && <span className={`mx-1 mb-5 h-0.5 flex-1 ${i < stepIndex ? "bg-emerald-400" : "bg-white/10"}`} />}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card mt-6 p-6">
        <h2 className="mb-4 font-semibold">Order details</h2>
        <ul className="divide-y divide-white/5 text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.variant.image} alt="" className="h-12 w-12 rounded-lg border border-white/10 object-cover" />
              <span className="flex-1">
                {i.name}
                <span className="block text-xs text-slate-400">{i.variantLabel} · qty {i.quantity}</span>
              </span>
              <span>{formatMoney(i.unitPriceCents * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm">
          <div className="flex justify-between text-slate-300"><span>Subtotal</span><span>{formatMoney(order.subtotalCents)}</span></div>
          {order.discountCents > 0 && <div className="flex justify-between text-emerald-300"><span>Discount ({order.discountCode})</span><span>−{formatMoney(order.discountCents)}</span></div>}
          <div className="flex justify-between text-slate-300"><span>Shipping</span><span>{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</span></div>
          <div className="flex justify-between pt-1 text-base font-semibold"><span>Total paid (demo)</span><span className="text-emerald-300">{formatMoney(order.totalCents)}</span></div>
        </div>
        <div className="mt-5 grid gap-4 rounded-xl bg-black/30 p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">Ship to</p>
            <p className="mt-1">{order.name}</p>
            <p className="text-slate-400">{order.address1}{order.address2 ? `, ${order.address2}` : ""}<br />{order.city}, {order.state} {order.zip}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">Payment</p>
            <p className="mt-1">Demo payment (no card charged)</p>
            <p className="text-xs text-slate-500">{order.paymentRef}</p>
          </div>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="btn-outline">Continue shopping</Link>
        {me ? <Link href="/account" className="btn-primary">View order history</Link> : <Link href="/account/signup" className="btn-primary">Create an account to track orders</Link>}
      </div>
    </div>
  );
}
