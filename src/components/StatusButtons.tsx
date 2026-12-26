"use client";
import { useFormStatus } from "react-dom";

function Submit({ status }: { status: string }) {
  const { pending } = useFormStatus();
  const cancel = status === "Cancelled";
  return (
    <button
      type="submit"
      name="status"
      value={status}
      disabled={pending}
      className={cancel ? "btn-outline !border-rose-400/40 !text-rose-200 hover:!bg-rose-500/10" : "btn-primary"}
      onClick={(e) => {
        if (cancel && !confirm("Cancel this order? Its items will go back into stock.")) e.preventDefault();
      }}
    >
      {cancel ? "Cancel order & restock" : `Mark as ${status}`}
    </button>
  );
}

export function StatusButtons({ orderId, next, action }: { orderId: number; next: string[]; action: (fd: FormData) => Promise<void> }) {
  if (!next.length) return <p className="text-sm text-slate-400">This order is complete. No further changes are needed.</p>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <input name="note" placeholder="Note for the timeline (optional), e.g. tracking number" className="input" maxLength={200} />
      <div className="flex flex-wrap gap-2">
        {next.map((s) => (
          <Submit key={s} status={s} />
        ))}
      </div>
    </form>
  );
}
