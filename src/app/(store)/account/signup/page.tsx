import Link from "next/link";
import { signUp } from "../actions";
import { AuthCard } from "../AuthCard";

export const metadata = { title: "Create an account" };

export default function SignUpPage({ searchParams }: { searchParams: { error?: string; next?: string } }) {
  const next = searchParams.next ?? "/account";
  return (
    <AuthCard title="Create your account" subtitle="Track orders and see your order history." error={searchParams.error} footer={<>Already have an account? <Link href={`/account/signin?next=${encodeURIComponent(next)}`} className="text-emerald-300 hover:underline">Sign in</Link></>}>
      <form action={signUp} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" name="name" autoComplete="name" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
          <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
        </div>
        <button className="btn-primary w-full !py-2.5">Create account</button>
      </form>
    </AuthCard>
  );
}
