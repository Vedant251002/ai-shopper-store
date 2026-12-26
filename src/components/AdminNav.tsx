"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: "▦" },
  { href: "/admin/orders", label: "Orders", icon: "🧾" },
  { href: "/admin/products", label: "Products", icon: "🧴" },
  { href: "/admin/customers", label: "Customers", icon: "👥" },
  { href: "/admin/questions", label: "What shoppers ask", icon: "✦" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {LINKS.map((l) => {
        const active = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-emerald-500/10 font-medium text-emerald-300 ring-1 ring-emerald-400/20" : "text-slate-300 hover:bg-white/[0.06]"}`}
          >
            <span className="w-5 text-center text-xs">{l.icon}</span>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
