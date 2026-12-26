import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-6xl font-semibold glow-text">404</p>
      <p className="mt-3 text-lg">We couldn&apos;t find that page.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/shop" className="btn-outline">Browse the shop</Link>
        <Link href="/assistant" className="btn-primary">✦ Ask the AI shopper</Link>
      </div>
    </div>
  );
}
