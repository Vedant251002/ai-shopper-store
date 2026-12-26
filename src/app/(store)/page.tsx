/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { Stars } from "@/components/Stars";
import { CATEGORY_LABELS } from "@/lib/catalog-data";
import { prisma } from "@/lib/db";

const PROMPTS = [
  "I need something for hiking that keeps water cold all day, under $35",
  "A leak-proof bottle for my 6 year old",
  "Compare the Summit and the Ridge",
  "What's a good gift under $25?",
];

const CATEGORY_IMAGES: Record<string, string> = {
  bottles: "/products/summit-insulated-bottle--ocean-blue.svg",
  tumblers: "/products/drift-straw-tumbler--lavender.svg",
  kids: "/products/sprout-kids-bottle--bubblegum-pink.svg",
  accessories: "/products/steel-straw-set--brushed-steel.svg",
};

export default async function Home() {
  const [featured, counts, reviews] = await Promise.all([
    prisma.product.findMany({ where: { featured: true, active: true }, include: { variants: true }, orderBy: { id: "asc" }, take: 8 }),
    prisma.product.groupBy({ by: ["category"], where: { active: true }, _count: true }),
    prisma.review.findMany({ where: { rating: 5 }, include: { product: { select: { name: true, slug: true } } }, orderBy: { id: "asc" }, take: 3 }),
  ]);
  const count = (c: string) => counts.find((x) => x.category === c)?._count ?? 0;

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-14 md:px-6 lg:grid-cols-2 lg:pt-20">
          <div className="animate-rise space-y-6">
            <span className="pill bg-emerald-400/10 text-emerald-200 ring-emerald-400/30">✦ New: shop by just describing what you need</span>
            <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Bottles that keep up
              <br />
              <span className="glow-text">with every adventure.</span>
            </h1>
            <p className="max-w-xl text-lg text-slate-300">
              Insulated bottles, tumblers and kids bottles that keep drinks ice cold for up to 48 hours. Not sure which one? Our AI shopper picks the right one for you in seconds.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/shop" className="btn-primary !px-6 !py-3 text-base">
                Shop the collection
              </Link>
              <Link href="/assistant" className="btn-outline !px-6 !py-3 text-base">
                ✦ Ask the AI shopper
              </Link>
            </div>
            <div className="flex flex-wrap gap-6 pt-2 text-sm text-slate-400">
              <span>❄ Up to 48h cold</span>
              <span>♨ Up to 24h hot</span>
              <span>🛡 Lifetime warranty</span>
            </div>
          </div>
          <div className="relative mx-auto h-[440px] w-full max-w-[560px] max-sm:h-[320px]">
            <div className="absolute inset-10 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="absolute inset-x-0 top-0 z-10 flex justify-center">
              <img src="/products/summit-insulated-bottle--sage-green.svg" alt="Summit Insulated Bottle in Sage Green" className="h-[380px] w-[380px] animate-float rounded-[2.5rem] border border-white/10 object-cover shadow-[0_30px_80px_-20px_rgba(16,185,129,0.45)] max-sm:h-[300px] max-sm:w-[300px]" />
            </div>
            <img src="/products/drift-straw-tumbler--blush-pink.svg" alt="Drift Straw Tumbler" className="absolute -left-2 bottom-0 z-20 h-40 w-40 animate-float rounded-3xl border border-white/10 object-cover shadow-2xl [animation-delay:-2s] max-sm:hidden" />
            <img src="/products/sprout-kids-bottle--sky-blue.svg" alt="Sprout Kids Bottle" className="absolute -right-2 bottom-6 z-20 h-36 w-36 animate-float rounded-3xl border border-white/10 object-cover shadow-2xl [animation-delay:-4s] max-sm:hidden" />
            <div className="card absolute right-0 top-10 z-20 px-4 py-3 text-sm max-sm:hidden">
              <p className="text-xs text-slate-400">Still icy after</p>
              <p className="text-2xl font-semibold text-cyan-200">36 hours</p>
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
                Skip the filters. Describe what you need like you would to a friend in the shop — it reads every spec, price and stock level and recommends the best match, with a reason for each pick.
              </p>
              <form action="/assistant" className="flex max-w-xl gap-2 pt-2">
                <input name="q" className="input !py-3 text-base" placeholder="e.g. a bottle for the gym under $30" aria-label="Ask the AI shopper" />
                <button className="btn-primary !px-5">Ask</button>
              </form>
            </div>
            <div className="space-y-3">
              {PROMPTS.map((p, i) => (
                <Link key={p} href={`/assistant?q=${encodeURIComponent(p)}`} className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm transition hover:border-emerald-400/50 hover:bg-emerald-400/5" style={{ marginLeft: `${(i % 2) * 24}px` }}>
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
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <Link key={key} href={`/shop?category=${key}`} className="card card-hover group overflow-hidden">
              <img src={CATEGORY_IMAGES[key]} alt={label} className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" />
              <div className="flex items-center justify-between p-4">
                <span className="font-medium">{label}</span>
                <span className="text-xs text-slate-400">{count(key)} items</span>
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
            <p className="text-sm text-slate-400">Our best-rated bottles and tumblers this season.</p>
          </div>
          <Link href="/shop?sort=rating" className="text-sm text-emerald-300 hover:text-emerald-200">See more →</Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.slice(0, 6).map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="mx-auto grid max-w-7xl gap-4 px-4 pt-20 md:grid-cols-3 md:px-6">
        {[
          ["🚚", "Free shipping over $50", "Fast 3–5 day delivery across the US. Same-day dispatch before 2pm."],
          ["↩", "30-day returns", "Changed your mind? Send it back unused for a full refund."],
          ["🛡", "Lifetime warranty", "If the insulation ever fails, we replace your bottle. For life."],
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
          {reviews.map((r) => (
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
