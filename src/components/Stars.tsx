export function Stars({ rating, count, size = "text-xs" }: { rating: number; count?: number; size?: string }) {
  const full = Math.round(rating);
  return (
    <span className={`inline-flex items-center gap-1 ${size}`} aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
      <span className="tracking-tight text-amber-300">
        {"★★★★★".slice(0, full)}
        <span className="text-slate-600">{"★★★★★".slice(full)}</span>
      </span>
      <span className="text-slate-400">
        {rating.toFixed(1)}
        {count !== undefined && ` (${count})`}
      </span>
    </span>
  );
}
