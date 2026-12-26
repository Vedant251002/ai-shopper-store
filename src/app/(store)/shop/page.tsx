import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/ProductCard";
import { ShopFilters, SortSelect } from "@/components/ShopFilters";
import { CATEGORY_LABELS } from "@/lib/catalog-data";
import { prisma } from "@/lib/db";
import { COLOR_FAMILIES } from "@/lib/shopper/engine";

export const metadata = { title: "Shop" };

type SP = { q?: string; category?: string; price?: string; capacity?: string; color?: string; sort?: string; instock?: string };

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const all = await prisma.product.findMany({ where: { active: true }, include: { variants: true }, orderBy: { id: "asc" } });
  const q = searchParams.q?.toLowerCase().trim();
  const [min, max] = (searchParams.price ?? "").split("-").map((n) => Number(n) * 100);
  const cap = Number(searchParams.capacity) || null;
  const colorWords = searchParams.color ? (COLOR_FAMILIES[searchParams.color] ?? [searchParams.color]) : null;

  let products = all
    .filter((p) => !searchParams.category || p.category === searchParams.category)
    .filter((p) => !q || [p.name, p.tagline, p.description, p.useCases, p.category].join(" ").toLowerCase().includes(q))
    .map((p) => {
      const variants = p.variants.filter(
        (v) =>
          (!searchParams.price || (v.priceCents >= min && v.priceCents <= max)) &&
          (!cap || v.capacityMl === cap) &&
          (!colorWords || colorWords.some((w) => v.color.toLowerCase().includes(w))) &&
          (searchParams.instock !== "1" || v.stock > 0),
      );
      return { ...p, variants };
    })
    .filter((p) => p.variants.length > 0);

  const minPrice = (p: (typeof products)[number]) => Math.min(...p.variants.map((v) => v.priceCents));
  const sorters: Record<string, (a: (typeof products)[number], b: (typeof products)[number]) => number> = {
    "price-asc": (a, b) => minPrice(a) - minPrice(b),
    "price-desc": (a, b) => minPrice(b) - minPrice(a),
    rating: (a, b) => b.rating - a.rating,
    cold: (a, b) => b.coldHours - a.coldHours,
    new: (a, b) => b.id - a.id,
    featured: (a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating,
  };
  products = [...products].sort(sorters[searchParams.sort ?? "featured"] ?? sorters.featured);
  const title = searchParams.category ? CATEGORY_LABELS[searchParams.category] ?? "Shop" : q ? `Results for “${searchParams.q}”` : "Shop all";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500"><Link href="/" className="hover:text-slate-300">Home</Link> / Shop</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-slate-400">{products.length} product{products.length === 1 ? "" : "s"}</p>
        </div>
        <Suspense>
          <SortSelect />
        </Suspense>
      </div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="card h-fit p-5 lg:sticky lg:top-24">
          <Suspense>
            <ShopFilters />
          </Suspense>
        </aside>
        <div>
          {products.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-lg font-medium">No products match those filters.</p>
              <p className="mt-1 text-sm text-slate-400">Try removing a filter, or describe what you need to the AI shopper.</p>
              <Link href={`/assistant${q ? `?q=${encodeURIComponent(q)}` : ""}`} className="btn-primary mt-5">✦ Ask the AI shopper</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
