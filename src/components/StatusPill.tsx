const STATUS: Record<string, string> = {
  Pending: "bg-amber-500/15 text-amber-200 ring-amber-400/20",
  Paid: "bg-sky-500/15 text-sky-200 ring-sky-400/20",
  Packed: "bg-violet-500/15 text-violet-200 ring-violet-400/20",
  Shipped: "bg-cyan-500/15 text-cyan-200 ring-cyan-400/20",
  Delivered: "bg-emerald-500/15 text-emerald-200 ring-emerald-400/20",
  Cancelled: "bg-rose-500/15 text-rose-200 ring-rose-400/20",
};

export function StatusPill({ status }: { status: string }) {
  return <span className={`pill ${STATUS[status] ?? ""}`}>{status}</span>;
}
