"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { setCompare, useCompare } from "@/lib/client-store";

export function CompareBar() {
  const list = useCompare();
  const path = usePathname();
  if (!list.length || path.startsWith("/compare") || path.startsWith("/checkout")) return null;
  return (
    <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 max-sm:bottom-20">
      <div className="card flex items-center gap-3 !bg-[#0a1020]/90 px-4 py-2.5 text-sm">
        <span className="text-slate-300">
          <span className="font-semibold text-cyan-300">{list.length}</span> of 3 to compare
        </span>
        <Link href={`/compare?items=${list.join(",")}`} className="btn-primary !py-1.5 text-xs">
          Compare now
        </Link>
        <button onClick={() => setCompare([])} className="text-xs text-slate-400 hover:text-white">
          Clear
        </button>
      </div>
    </div>
  );
}
