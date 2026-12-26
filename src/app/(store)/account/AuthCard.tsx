import Link from "next/link";

export function AuthCard({ title, subtitle, error, children, footer }: { title: string; subtitle: string; error?: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card space-y-5 p-8">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl logo-glow text-xl">✦</div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
        {error && <p className="rounded-xl bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">{error}</p>}
        {children}
        <p className="text-center text-sm text-slate-400">{footer}</p>
      </div>
      <p className="mt-4 text-center text-xs text-slate-500">
        Demo account: alex@example.com / demo1234 · <Link className="hover:text-slate-300" href="/">Back to the store</Link>
      </p>
    </div>
  );
}
