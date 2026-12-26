"use client";
import { toggleCompare, useCompare } from "@/lib/client-store";

export function CompareToggle({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const list = useCompare();
  const on = list.includes(slug);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleCompare(slug);
      }}
      aria-pressed={on}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition ${on ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200" : "border-white/15 bg-black/30 text-slate-300 hover:border-cyan-400/40"}`}
    >
      <span className={`flex h-3.5 w-3.5 items-center justify-center rounded border ${on ? "border-cyan-300 bg-cyan-400 text-slate-950" : "border-slate-500"}`}>{on ? "✓" : ""}</span>
      {compact ? "Compare" : on ? "Added to compare" : "Compare"}
    </button>
  );
}
