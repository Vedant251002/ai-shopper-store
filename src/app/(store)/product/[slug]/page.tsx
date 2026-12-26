import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductBuyBox } from "@/components/ProductBuyBox";
import { ProductCard } from "@/components/ProductCard";
import { Stars } from "@/components/Stars";
import { CATEGORY_LABELS } from "@/lib/catalog-data";
import { prisma } from "@/lib/db";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const p = await prisma.product.findUnique({ where: { slug: params.slug }, select: { name: true, tagline: true } });
  return p ? { title: p.name, description: p.tagline } : {};
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await prisma.product.findFirst({
    where: { slug: params.slug, active: true },
    include: { variants: { orderBy: [{ capacityMl: "asc" }, { id: "asc" }] }, reviews: { orderBy: { createdAt: "desc" } } },
  });
  if (!p) notFound();
  const related = await prisma.product.findMany({ where: { category: p.category, active: true, NOT: { id: p.id } }, include: { variants: true }, take: 3, orderBy: { rating: "desc" } });
  const sizes = p.variants.map((v) => v.capacityMl).filter((c): c is number => !!c);
  const specs: [string, string][] = [
    ["Capacity", sizes.length ? [...new Set(sizes)].map((c) => (c >= 1000 ? `${c / 1000}L` : `${c}ml`)).join(" / ") : "—"],
    ["Keeps cold", p.coldHours ? `Up to ${p.coldHours} hours` : "—"],
    ["Keeps hot", p.hotHours ? `Up to ${p.hotHours} hours` : p.category === "accessories" ? "—" : "Not for hot drinks"],
    ["Weight", `${p.weightG} g`],
    ["Material", p.material],
    ["Dishwasher safe", p.dishwasherSafe ? "Yes" : "Hand wash only"],
    ["BPA free", p.bpaFree ? "Yes" : "No"],
    ["Leak-proof", p.leakProof ? "Yes" : "No (splash resistant)"],
  ];
  if (p.ageRange) specs.push(["Recommended age", p.ageRange]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <p className="mb-6 text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-300">Home</Link> / <Link href={`/shop?category=${p.category}`} className="hover:text-slate-300">{CATEGORY_LABELS[p.category]}</Link> / {p.name}
      </p>
      <ProductBuyBox slug={p.slug} name={p.name} variants={p.variants}>
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{p.name}</h1>
          <Stars rating={p.rating} count={p.reviewCount} size="text-sm" />
          <p className="text-lg text-slate-300">{p.tagline}</p>
          <p className="text-sm leading-relaxed text-slate-400">{p.description}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {p.coldHours > 0 && <span className="pill bg-cyan-500/10 text-cyan-200">❄ {p.coldHours}h cold</span>}
            {p.hotHours > 0 && <span className="pill bg-orange-500/10 text-orange-200">♨ {p.hotHours}h hot</span>}
            {p.leakProof && <span className="pill bg-emerald-500/10 text-emerald-200">Leak-proof</span>}
            {p.dishwasherSafe && <span className="pill bg-white/5 text-slate-300">Dishwasher safe</span>}
          </div>
        </div>
      </ProductBuyBox>

      <div className="mt-14 grid gap-8 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <h2 className="border-b border-white/10 px-5 py-4 font-semibold">Specifications</h2>
          <table className="w-full text-sm">
            <tbody>
              {specs.map(([k, v]) => (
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
