import Link from "next/link";

export function Logo({ href = "/", sub }: { href?: string; sub?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl logo-glow">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M2 19 L9 7 L13 13 L16 9 L22 19 Z" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block font-semibold tracking-tight">Trailhead</span>
        <span className="block text-[11px] text-slate-400">{sub ?? "Bottles & Gear"}</span>
      </span>
    </Link>
  );
}
