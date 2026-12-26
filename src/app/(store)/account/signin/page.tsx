import Link from "next/link";
import { signIn } from "../actions";
import { AuthCard } from "../AuthCard";

export const metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: { searchParams: { error?: string; next?: string } }) {
  const next = searchParams.next ?? "/account";
  return (
    <AuthCard title="Welcome back" subtitle="Sign in to see your orders and check out faster." error={searchParams.error} footer={<>New here? <Link href={`/account/signup?next=${encodeURIComponent(next)}`} className="text-emerald-300 hover:underline">Create an account</Link></>}>
      <form action={signIn} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
        </div>
        <button className="btn-primary w-full !py-2.5">Sign in</button>
      </form>
    </AuthCard>
  );
}
