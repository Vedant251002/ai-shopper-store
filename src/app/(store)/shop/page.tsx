import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/ProductCard";
import { ShopFilters, SortSelect, type FilterGroup } from "@/components/ShopFilters";
import { CATEGORY_FILTERS, CATEGORY_LABELS, isCategory, LETTER_SIZES, materialFamily, parseSpecs, passesFilter, PRICE_BUCKETS, splitTags } from "@/lib/catalog-config";
import { prisma } from "@/lib/db";
import { COLOR_FAMILIES } from "@/lib/shopper/engine";

export const metadata = { title: "Shop" };
export const dynamic = "force-dynamic";

type SP = Record<string, string | undefined>;

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const all = await prisma.product.findMany({ where: { active: true }, include: { variants: true }, orderBy: { id: "asc" } });
  const category = isCategory(searchParams.category) ? searchParams.category : null;
  const words = (searchParams.q ?? "").toLowerCase().trim().slice(0, 80).split(/\s+/).filter(Boolean);
  const [min, max] = (searchParams.price ?? "").split("-").map((n) => Number(n) * 100);
  const colorWords = searchParams.color ? (COLOR_FAMILIES[searchParams.color] ?? [searchParams.color]) : null;
  const size = searchParams.size ?? null;
  const attrFilters = category ? CATEGORY_FILTERS[category].filter((f) => searchParams[f.key]) : [];

  const inCategory = all.filter((p) => !category || p.category === category);
  let products = inCategory
    .filter((p) => !words.length || words.every((w) => [p.name, p.tagline, p.description, p.tags, p.kind.replace(/-/g, " "), CATEGORY_LABELS[p.category as keyof typeof CATEGORY_LABELS] ?? ""].join(" ").toLowerCase().includes(w)))
    .filter((p) => attrFilters.every((f) => passesFilter(f.key, searchParams[f.key]!, { specs: parseSpecs(p.specs), ageRange: p.ageRange })))
    .map((p) => {
      const variants = p.variants.filter(
        (v) =>
          (!searchParams.price || (v.priceCents >= min && v.priceCents <= max)) &&
          (!size || v.size === size) &&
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
    new: (a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id,
    featured: (a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating,
  };
  products = [...products].sort(sorters[searchParams.sort ?? "featured"] ?? sorters.featured);
  const title = category ? CATEGORY_LABELS[category] : words.length ? `Results for “${searchParams.q}”` : "Shop all";

  // Filters that fit the category being viewed.
  const groups: FilterGroup[] = [];
  if (category) {
    const sizeProducts = inCategory.filter((p) => ["letter", "shoe", "waist"].includes(p.sizeType));
    const letters = LETTER_SIZES.filter((s) => sizeProducts.some((p) => p.sizeType === "letter" && p.variants.some((v) => v.size === s)));
    const shoes = [...new Set(sizeProducts.filter((p) => p.sizeType === "shoe").flatMap((p) => p.variants.map((v) => v.size)))].sort((a, b) => Number(a) - Number(b));
    if (letters.length) groups.push({ key: "size", label: category === "kids" ? "Size" : "Clothing size", options: letters.map((s) => [s, s]) });
    if (shoes.length) groups.push({ key: "size", label: category === "kids" ? "Kids shoe size" : "Shoe size", options: shoes.map((s) => [s, s]) });
    for (const f of CATEGORY_FILTERS[category]) {
      if (f.key === "material") {
        const fams = [...new Set(inCategory.map((p) => materialFamily(parseSpecs(p.specs).material)).filter((m): m is string => !!m))].sort();
        if (fams.length > 1) groups.push({ key: "material", label: "Material", options: fams.map((m) => [m, m]) });
      } else if (f.options) groups.push({ key: f.key, label: f.label, options: f.options });
      else groups.push({ key: f.key, label: f.label, toggle: true });
    }
  }
  const usesShown = category ? [...new Set(inCategory.flatMap((p) => splitTags(p.tags)))] : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500"><Link href="/" className="hover:text-slate-300">Home</Link> / <Link href="/shop" className="hover:text-slate-300">Shop</Link>{category ? ` / ${CATEGORY_LABELS[category]}` : ""}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-slate-400">{products.length} product{products.length === 1 ? "" : "s"}{category && usesShown.includes("gift") ? " · great gift ideas inside" : ""}</p>
        </div>
        <Suspense>
          <SortSelect />
        </Suspense>
      </div>
      <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="card h-fit p-5 lg:sticky lg:top-24">
          <Suspense>
            <ShopFilters priceBuckets={PRICE_BUCKETS[category ?? "all"]} groups={groups} />
          </Suspense>
        </aside>
        <div>
          {products.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-lg font-medium">No products match those filters.</p>
              <p className="mt-1 text-sm text-slate-400">Try removing a filter, or describe what you need to the AI shopper.</p>
              <Link href={`/assistant${words.length ? `?q=${encodeURIComponent(searchParams.q ?? "")}` : ""}`} className="btn-primary mt-5">✦ Ask the AI shopper</Link>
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
