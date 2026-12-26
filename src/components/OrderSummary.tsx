import { formatMoney } from "@/lib/money";
import { FREE_SHIPPING_THRESHOLD_CENTS, type Totals } from "@/lib/pricing";

export function TotalsBlock({ totals }: { totals: Totals }) {
  const progress = Math.min(100, ((FREE_SHIPPING_THRESHOLD_CENTS - totals.freeShippingRemainingCents) / FREE_SHIPPING_THRESHOLD_CENTS) * 100);
  return (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between text-slate-300"><span>Subtotal</span><span>{formatMoney(totals.subtotalCents)}</span></div>
      {totals.discountCents > 0 && (
        <div className="flex justify-between text-emerald-300"><span>Discount ({totals.discountCode})</span><span>−{formatMoney(totals.discountCents)}</span></div>
      )}
      <div className="flex justify-between text-slate-300">
        <span>Shipping</span>
        <span>{totals.shippingCents === 0 ? <span className="text-emerald-300">Free</span> : formatMoney(totals.shippingCents)}</span>
      </div>
      {totals.freeShippingRemainingCents > 0 && totals.subtotalCents > 0 && (
        <div className="space-y-1.5 pt-1">
          <p className="text-xs text-slate-400">Add {formatMoney(totals.freeShippingRemainingCents)} more for free shipping.</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" style={{ width: `${progress}%` }} /></div>
        </div>
      )}
      <div className="flex justify-between border-t border-white/10 pt-3 text-base font-semibold"><span>Total</span><span className="text-emerald-300">{formatMoney(totals.totalCents)}</span></div>
      <p className="text-[11px] text-slate-500">Totals are calculated by our server from current prices.</p>
    </div>
  );
}
