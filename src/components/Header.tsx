"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart, useCompare } from "@/lib/client-store";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop?category=clothing", label: "Clothing" },
  { href: "/shop?category=electronics", label: "Electronics" },
  { href: "/shop?category=home", label: "Home" },
  { href: "/shop?category=beauty", label: "Beauty" },
  { href: "/shop?category=sports", label: "Sports" },
  { href: "/shop?category=kids", label: "Kids" },
];

export function Header({ customerName }: { customerName: string | null }) {
  const cart = useCart();
  const compare = useCompare();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(false);
  const count = cart.reduce((s, i) => s + i.quantity, 0);

  useEffect(() => {
    const onAdd = () => {
      setBump(true);
      setTimeout(() => setBump(false), 600);
    };
    window.addEventListener("tb:added", onAdd);
    return () => window.removeEventListener("tb:added", onAdd);
  }, []);
  useEffect(() => setOpen(false), [path]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060912]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 md:px-6">
        <Logo />
        <nav className="hidden items-center gap-0.5 xl:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-2.5 py-2 text-sm text-slate-300 transition hover:bg-white/[0.06] hover:text-white">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/assistant" className="hidden items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm font-medium text-emerald-200 transition hover:border-emerald-300/60 hover:bg-emerald-400/20 sm:inline-flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            AI shopper
          </Link>
          {compare.length > 0 && (
            <Link href={`/compare?items=${compare.join(",")}`} className="btn-ghost hidden md:inline-flex" title="Compare">
              ⇄ <span className="text-xs">Compare ({compare.length})</span>
            </Link>
          )}
          <Link href="/account" className="btn-ghost hidden md:inline-flex" title="Account">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
            <span className="max-w-24 truncate text-xs">{customerName ? customerName.split(" ")[0] : "Sign in"}</span>
          </Link>
          <Link href="/cart" className={`btn-outline relative !px-3 transition ${bump ? "scale-110 border-emerald-400/70" : ""}`} aria-label={`Cart, ${count} items`}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" /><circle cx="10" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" /></svg>
            {count > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-400 px-1 text-[11px] font-bold text-slate-950">{count}</span>}
          </Link>
          <button className="btn-ghost !px-2 xl:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={open ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} /></svg>
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-white/10 px-4 py-3 xl:hidden">
          {[...LINKS, { href: "/assistant", label: "✦ AI shopper" }, { href: "/compare", label: "Compare" }, { href: "/account", label: customerName ? "My account" : "Sign in" }].map((l) => (
            <Link key={l.href} href={l.href} className="block rounded-lg px-3 py-2.5 text-sm text-slate-200 hover:bg-white/[0.06]">
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
