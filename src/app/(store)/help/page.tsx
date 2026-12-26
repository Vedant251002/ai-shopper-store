import Link from "next/link";
import { POLICIES } from "@/lib/policies";

export const metadata = { title: "Help & policies" };

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Help & policies</h1>
      <p className="mt-1 text-sm text-slate-400">The AI shopper answers questions from these same policies.</p>
      <div className="mt-8 space-y-4">
        {POLICIES.map((p) => (
          <section key={p.id} id={p.id} className="card scroll-mt-24 p-6">
            <h2 className="font-semibold">{p.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{p.text}</p>
          </section>
        ))}
      </div>
      <Link href="/assistant" className="btn-primary mt-8">✦ Ask the AI shopper a question</Link>
    </div>
  );
}
