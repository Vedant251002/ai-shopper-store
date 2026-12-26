/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { Stars } from "@/components/Stars";
import { CATEGORY_KEYS, CATEGORY_LABELS, type CategoryKey } from "@/lib/catalog-config";
import { prisma } from "@/lib/db";

const PROMPTS = [
  "Noise-cancelling headphones under $100",
  "A birthday gift for my dad under $50",
  "Waterproof running shoes in size 9",
  "Something for a 6 year old who loves building",
  "A non-stick pan that's dishwasher safe",
  "Compare the Aurora Pro and the Aurora Lite",
];

const CATEGORY_IMAGES: Record<CategoryKey, string> = {
  clothing: "/products/stormline-waterproof-rain-jacket--olive.svg",
  electronics: "/products/aurora-pro-noise-cancelling-headphones--navy.svg",
  home: "/products/crisp-5-5l-air-fryer--black.svg",
  beauty: "/products/calm-ritual-skincare-gift-set.svg",
  sports: "/products/basecamp-2-person-tent--forest-green.svg",
  kids: "/products/brickworks-500-piece-building-set--classic-mix.svg",
};

const HERO_TILES = [
  { src: "/products/aurora-pro-noise-cancelling-headphones--midnight-black.svg", label: "Electronics" },
  { src: "/products/strider-waterproof-trail-running-shoes--ember-orange.svg", label: "Clothing & shoes" },
  { src: "/products/everyday-non-stick-frying-pan--sage-green.svg", label: "Home & kitchen" },
  { src: "/products/daily-dew-hydrating-moisturizer.svg", label: "Beauty" },
  { src: "/products/ascent-hiking-backpack--ember-orange.svg", label: "Sports & outdoors" },
  { src: "/products/codey-coding-robot-kit--space-blue.svg", label: "Kids & toys" },
];

export const dynamic = "force-dynamic";

export default async function Home() {
  const [featured, counts, reviews] = await Promise.all([
    prisma.product.findMany({ where: { featured: true, active: true }, include: { variants: true }, orderBy: { id: "asc" } }),
    prisma.product.groupBy({ by: ["category"], where: { active: true }, _count: true }),
    prisma.review.findMany({ where: { rating: 5, product: { slug: { in: ["aurora-pro-noise-cancelling-headphones", "everyday-non-stick-frying-pan", "brickworks-500-piece-building-set"] } } }, include: { product: { select: { name: true, slug: true } } }, orderBy: { id: "asc" } }),
  ]);
  const count = (c: string) => counts.find((x) => x.category === c)?._count ?? 0;
  const total = counts.reduce((s, c) => s + c._count, 0);
  // One favourite from each category, so the home page shows the whole store.
  const favourites = CATEGORY_KEYS.map((c) => featured.find((p) => p.category === c)).filter((p): p is (typeof featured)[number] => !!p);
  const quotes = [...new Map(reviews.map((r) => [r.product.slug, r])).values()].slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-14 md:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
          <div className="animate-rise space-y-6">
            <span className="pill bg-emerald-400/10 text-emerald-200 ring-emerald-400/30">✦ New: shop by simply describing what you need</span>
            <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Everything for everyday life,
              <br />
              <span className="glow-text">found in seconds.</span>
            </h1>
            <p className="max-w-xl text-lg text-slate-300">
              {total} hand-picked products across clothing, electronics, home, beauty, sports and toys. Not sure which one? Our AI shopper reads every spec, size and price and picks the right one for you.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/shop" className="btn-primary !px-6 !py-3 text-base">
                Shop all categories
              </Link>
              <Link href="/assistant" className="btn-outline !px-6 !py-3 text-base">
                ✦ Ask the AI shopper
              </Link>
            </div>
            <div className="flex flex-wrap gap-6 pt-2 text-sm text-slate-400">
              <span>🚚 Free shipping over $50</span>
              <span>↩ 30-day returns</span>
              <span>✦ Help in plain words</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="absolute inset-10 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="relative grid grid-cols-3 gap-3">
              {HERO_TILES.map((t, i) => (
                <div key={t.src} className={`group relative overflow-hidden rounded-3xl border border-white/10 shadow-[0_20px_60px_-25px_rgba(16,185,129,0.5)] ${i % 2 ? "translate-y-6" : ""} animate-float`} style={{ animationDelay: `${-i * 1.1}s` }}>
                  <img src={t.src} alt={t.label} className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" />
                  <span className="absolute inset-x-2 bottom-2 rounded-lg bg-black/55 px-2 py-1 text-center text-[11px] text-slate-200 backdrop-blur">{t.label}</span>
                </div>
              ))}
            </div>
            <div className="card absolute -bottom-16 left-1/2 z-20 w-max -translate-x-1/2 px-4 py-2.5 text-sm max-sm:hidden">
              <span className="text-slate-400">“A gift for my dad under $50”</span> <span className="text-emerald-300">→ 3 picks in 1 second</span>
            </div>
          </div>
        </div>
      </section>

      {/* AI shopper entry */}
      <section className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="card overflow-hidden p-6 md:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl logo-glow text-xl">✦</div>
              <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
                Ask the <span className="glow-text">AI shopper</span>
              </h2>
              <p className="max-w-lg text-slate-300">
                Skip the filters. Describe what you need the way you would to a friend in a shop: what it&apos;s for, who it&apos;s for, your size and budget. It checks every spec, price and stock level and recommends the best match, with a reason for each pick.
              </p>
              <form action="/assistant" className="flex max-w-xl gap-2 pt-2">
                <input name="q" className="input !py-3 text-base" placeholder="e.g. a gift for my mom who loves cooking" aria-label="Ask the AI shopper" />
                <button className="btn-primary !px-5">Ask</button>
              </form>
            </div>
            <div className="space-y-2.5">
              {PROMPTS.map((p, i) => (
                <Link key={p} href={`/assistant?q=${encodeURIComponent(p)}`} className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm transition hover:border-emerald-400/50 hover:bg-emerald-400/5 sm:ml-[var(--offset)]" style={{ ["--offset" as string]: `${(i % 2) * 24}px` }}>
                  <span className="text-slate-200">“{p}”</span>
                  <span className="text-emerald-300 transition group-hover:translate-x-1">→</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 pt-20 md:px-6">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-semibold tracking-tight">Shop by category</h2>
          <Link href="/shop" className="text-sm text-emerald-300 hover:text-emerald-200">View all →</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {CATEGORY_KEYS.map((key) => (
            <Link key={key} href={`/shop?category=${key}`} className="card card-hover group overflow-hidden">
              <img src={CATEGORY_IMAGES[key]} alt={CATEGORY_LABELS[key]} className="aspect-[4/3] w-full rounded-t-2xl object-cover transition duration-500 group-hover:scale-105" />
              <div className="flex items-center justify-between gap-2 p-4">
                <span className="text-sm font-medium leading-snug">{CATEGORY_LABELS[key]}</span>
                <span className="shrink-0 text-xs text-slate-400">{count(key)}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 pt-20 md:px-6">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Customer favourites</h2>
            <p className="text-sm text-slate-400">A best-seller from every department this season.</p>
          </div>
          <Link href="/shop?sort=rating" className="text-sm text-emerald-300 hover:text-emerald-200">See more →</Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {favourites.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="mx-auto grid max-w-7xl gap-4 px-4 pt-20 md:grid-cols-3 md:px-6">
        {[
          ["🚚", "Free shipping over $50", "Fast 3–5 day delivery across the US. Same-day dispatch before 2pm."],
          ["↩", "30-day returns", "Changed your mind? Send it back unused for a full refund."],
          ["🛡", "Warranty on everything", "Every product is covered against defects, many for life."],
        ].map(([icon, title, text]) => (
          <div key={title} className="card flex gap-4 p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-lg">{icon}</span>
            <div>
              <p className="font-medium">{title}</p>
              <p className="text-sm text-slate-400">{text}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Reviews */}
      <section className="mx-auto max-w-7xl px-4 pt-20 md:px-6">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">What customers say</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {quotes.map((r) => (
            <figure key={r.id} className="card space-y-3 p-5">
              <Stars rating={r.rating} />
              <blockquote className="text-sm text-slate-200">“{r.body}”</blockquote>
              <figcaption className="text-xs text-slate-400">
                {r.author} on <Link href={`/product/${r.product.slug}`} className="text-emerald-300 hover:underline">{r.product.name}</Link>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
