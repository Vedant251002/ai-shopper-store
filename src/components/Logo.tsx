import Link from "next/link";

export function Logo({ href = "/", sub }: { href?: string; sub?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl logo-glow">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 21V8" />
          <path d="M12 8c0-3 2-5 5-5 0 3-2 5-5 5Z" />
          <path d="M12 13c0-3-2.2-5-5.5-5 0 3.2 2.2 5 5.5 5Z" />
          <path d="M12 17.5c0-2.6 2-4.5 5-4.5 0 2.7-2 4.5-5 4.5Z" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block font-semibold tracking-tight">Fernway</span>
        <span className="block text-[11px] text-slate-400">{sub ?? "Market"}</span>
      </span>
    </Link>
  );
}
