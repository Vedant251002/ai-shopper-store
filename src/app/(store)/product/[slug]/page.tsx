import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductBuyBox } from "@/components/ProductBuyBox";
import { ProductCard } from "@/components/ProductCard";
import { Stars } from "@/components/Stars";
import { CATEGORY_LABELS, CATEGORY_SPECS, formatSpec, highlightFor, isCategory, parseSpecs, SPECS } from "@/lib/catalog-config";
import { prisma } from "@/lib/db";

const SIZE_LABEL: Record<string, string> = { letter: "Size", shoe: "Size (US)", waist: "Waist (in)", ml: "Size", L: "Capacity", GB: "Storage", in: "Laptop size", diameter: "Diameter", lb: "Weight range", bed: "Bed size", toy: "Size" };

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const p = await prisma.product.findUnique({ where: { slug: params.slug }, select: { name: true, tagline: true } });
  return p ? { title: p.name, description: p.tagline } : {};
}

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await prisma.product.findFirst({
    where: { slug: params.slug, active: true },
    include: { variants: { orderBy: [{ sizeValue: "asc" }, { id: "asc" }] }, reviews: { orderBy: { createdAt: "desc" } } },
  });
  if (!p) notFound();
  // Same kind first (other headphones), then the rest of the category.
  const related = (await prisma.product.findMany({ where: { category: p.category, active: true, NOT: { id: p.id } }, include: { variants: true }, orderBy: { rating: "desc" } }))
    .sort((a, b) => Number(b.kind === p.kind) - Number(a.kind === p.kind))
    .slice(0, 3);
  const specs = parseSpecs(p.specs);
  const keys = isCategory(p.category) ? CATEGORY_SPECS[p.category] : Object.keys(specs);
  const rows: [string, string][] = keys.filter((k) => specs[k] !== undefined && SPECS[k]).map((k) => [SPECS[k].label, formatSpec(k, specs[k])]);
  const sizes = [...new Set(p.variants.map((v) => v.size))].filter((s) => s !== "One size");
  if (sizes.length) rows.unshift([SIZE_LABEL[p.sizeType] ?? "Sizes", sizes.join(" · ")]);
  if (p.ageRange) rows.unshift(["Recommended age", p.ageRange]);
  const badges = [highlightFor({ category: p.category, specs, ageRange: p.ageRange }), specs.waterproof === true ? "Waterproof" : null, specs.dishwasherSafe === true ? "Dishwasher safe" : null, specs.vegan === true ? "Vegan" : null, specs.wireless === true ? "Wireless" : null]
    .filter((b, i, a): b is string => !!b && a.indexOf(b) === i)
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <p className="mb-6 text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-300">Home</Link> / <Link href={`/shop?category=${p.category}`} className="hover:text-slate-300">{CATEGORY_LABELS[p.category as keyof typeof CATEGORY_LABELS] ?? p.category}</Link> / {p.name}
      </p>
      <ProductBuyBox slug={p.slug} name={p.name} variants={p.variants} sizeLabel={SIZE_LABEL[p.sizeType] ?? "Size"}>
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{p.name}</h1>
          <Stars rating={p.rating} count={p.reviewCount} size="text-sm" />
          <p className="text-lg text-slate-300">{p.tagline}</p>
          <p className="text-sm leading-relaxed text-slate-400">{p.description}</p>
          {badges.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {badges.map((b, i) => (
                <span key={b} className={`pill ${i === 0 ? "bg-cyan-500/10 text-cyan-200" : "bg-white/5 text-slate-300"}`}>{b}</span>
              ))}
            </div>
          )}
        </div>
      </ProductBuyBox>

      <div className="mt-14 grid gap-8 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <h2 className="border-b border-white/10 px-5 py-4 font-semibold">Specifications</h2>
          <table className="w-full text-sm">
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k} className="border-b border-white/5 last:border-0">
                  <td className="w-44 px-5 py-3 text-slate-400">{k}</td>
                  <td className="px-5 py-3 text-slate-100">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Reviews</h2>
            <Stars rating={p.rating} count={p.reviewCount} size="text-sm" />
          </div>
          <ul className="space-y-4">
            {p.reviews.map((r) => (
              <li key={r.id} className="border-b border-white/5 pb-4 last:border-0 last:pb-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{r.title}</p>
                  <Stars rating={r.rating} />
                </div>
                <p className="mt-1 text-sm text-slate-300">{r.body}</p>
                <p className="mt-1 text-xs text-slate-500">{r.author} · Verified buyer</p>
              </li>
            ))}
          </ul>
          <Link href={`/assistant?q=${encodeURIComponent(`Tell me about the ${p.shortName}`)}`} className="btn-outline mt-5 w-full">
            ✦ Ask the AI shopper about the {p.shortName}
          </Link>
        </section>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-xl font-semibold">You may also like</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <ProductCard key={r.id} p={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
