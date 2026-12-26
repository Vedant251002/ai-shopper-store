import Link from "next/link";
import { AdminNav } from "@/components/AdminNav";
import { Logo } from "@/components/Logo";
import { DEMO_BANNER, isDemoMode } from "@/lib/demo";

export const metadata = { title: { default: "Admin", template: "%s · Fernway admin" } };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const demo = isDemoMode();
  return (
    <div className="flex min-h-screen flex-col">
      {demo && (
        <div className="border-b border-amber-400/20 bg-amber-400/10 px-4 py-1.5 text-center text-xs font-medium text-amber-100" role="status">
          {DEMO_BANNER}
        </div>
      )}
    <div className="flex flex-1 flex-col md:flex-row">
      <div className="shrink-0 border-b border-white/10 bg-white/[0.03] md:w-60 md:border-b-0 md:border-r">
        <aside className="flex flex-col gap-6 px-4 py-5 md:sticky md:top-0 md:h-screen md:py-6">
          <Logo href="/admin" sub="Store admin" />
          <AdminNav />
          <div className="mt-auto hidden space-y-2 md:block">
            {!process.env.ADMIN_PASSWORD && !demo && (
              <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">Open to everyone: set ADMIN_PASSWORD to protect this area.</p>
            )}
            <Link href="/" className="btn-outline w-full text-xs">← View the store</Link>
          </div>
        </aside>
      </div>
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">{children}</div>
      </main>
    </div>
    </div>
  );
}
