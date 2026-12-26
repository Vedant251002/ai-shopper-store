import Link from "next/link";
import { AddVariantButton, CompareAddSelect, CompareSync } from "@/components/CompareClient";
import { ProductImage } from "@/components/ProductImage";
import { compareProducts, fromPrice } from "@/lib/compare";
import { CATEGORY_LABELS } from "@/lib/catalog-config";
import { prisma } from "@/lib/db";
import { shortMoney } from "@/lib/money";

export const metadata = { title: "Compare" };
export const dynamic = "force-dynamic";

export default async function ComparePage({ searchParams }: { searchParams: { items?: string } }) {
  const slugs = [...new Set((searchParams.items ?? "").split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 3);
  const [found, all] = await Promise.all([
    prisma.product.findMany({ where: { slug: { in: slugs }, active: true }, include: { variants: { orderBy: [{ sizeValue: "asc" }, { priceCents: "asc" }] } } }),
    prisma.product.findMany({ where: { active: true }, select: { slug: true, name: true, category: true, kind: true }, orderBy: { name: "asc" } }),
  ]);
  const products = slugs.map((s) => found.find((p) => p.slug === s)).filter((p): p is (typeof found)[number] => !!p);
  const rows = products.length ? compareProducts(products) : [];
  // Products are compared within a category, on that category's own specs.
  const category = products[0]?.category;
  const sameKind = products[0]?.kind;
  const options = (category ? all.filter((o) => o.category === category) : all).sort((a, b) => Number(b.kind === sameKind) - Number(a.kind === sameKind) || a.name.localeCompare(b.name));
  const mixed = products.some((p) => p.category !== category);
  const without = (slug: string) => products.filter((p) => p.slug !== slug).map((p) => p.slug).join(",");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <CompareSync slugs={products.map((p) => p.slug)} hasParam={searchParams.items !== undefined} />
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Compare products</h1>
          <p className="text-sm text-slate-400">{category ? `Comparing ${CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS]?.toLowerCase() ?? "products"} side by side, on the specs that matter for them. The best value in each row is highlighted.` : "Side by side, with the best value in each row highlighted."}</p>
          {mixed && <p className="mt-1 text-xs text-amber-200">These products are from different categories, so only the details they share are compared.</p>}
        </div>
        {products.length > 0 && products.length < 3 && (
          <div className="w-72">
            <CompareAddSelect options={options} current={products.map((p) => p.slug)} />
          </div>
        )}
      </div>

      {products.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-lg font-medium">Nothing to compare yet.</p>
          <p className="mt-1 text-sm text-slate-400">Tick “Compare” on up to three products, or ask the AI shopper to compare them for you.</p>
          <div className="mx-auto mt-5 flex max-w-md flex-col gap-3 sm:flex-row">
            <CompareAddSelect options={all} current={[]} />
            <Link href="/assistant?q=Compare%20the%20Aurora%20Pro%20and%20the%20Aurora%20Lite" className="btn-primary">✦ Ask the AI shopper</Link>
          </div>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="!bg-transparent">
              <tr>
                <th className="w-44 p-4" />
                {products.map((p) => {
                  const v = p.variants.find((x) => x.stock > 0 && x.priceCents === fromPrice(p)) ?? p.variants.find((x) => x.stock > 0);
                  return (
                    <th key={p.id} className="p-4 align-top font-normal">
                      <div className="max-w-[220px] space-y-3 text-left">
                        <Link href={`/product/${p.slug}`} className="block overflow-hidden rounded-xl border border-white/10">
                          <ProductImage src={(v ?? p.variants[0]).image} alt={p.name} />
                        </Link>
                        <Link href={`/product/${p.slug}`} className="block font-medium text-white hover:text-emerald-200">{p.name}</Link>
                        <p className="text-lg font-semibold text-emerald-300">from {shortMoney(fromPrice(p))}</p>
                        <AddVariantButton variantId={v?.id ?? null} />
                        <Link href={`/compare?items=${without(p.slug)}`} className="block text-center text-xs text-slate-500 hover:text-rose-300">Remove</Link>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-t border-white/5">
                  <td className="p-4 text-slate-400">{r.label}</td>
                  {r.values.map((val, i) => (
                    <td key={i} className="p-4">
                      <span className={r.best === i ? "inline-flex items-center gap-1.5 rounded-lg bg-emerald-400/10 px-2 py-1 font-semibold text-emerald-300 ring-1 ring-emerald-400/30" : "text-slate-200"}>
                        {val}
                        {r.best === i && <span className="text-[10px] uppercase tracking-wide">Best</span>}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
