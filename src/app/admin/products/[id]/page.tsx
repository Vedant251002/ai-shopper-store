/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/ProductForm";
import { ART_STYLES, isCategory, parseSpecs, SIZE_TYPES, splitTags } from "@/lib/catalog-config";
import { prisma } from "@/lib/db";
import { isDemoMode } from "@/lib/demo";
import { adjustStock, saveProduct, type ProductInput } from "../../actions";

export const metadata = { title: "Edit product" };
export const dynamic = "force-dynamic";

export default async function EditProduct({ params, searchParams }: { params: { id: string }; searchParams: { saved?: string; error?: string } }) {
  const p = await prisma.product.findUnique({ where: { id: Number(params.id) || 0 }, include: { variants: { orderBy: [{ sizeValue: "asc" }, { id: "asc" }] } } });
  if (!p) notFound();
  const history = await prisma.stockAdjustment.findMany({ where: { variant: { productId: p.id } }, include: { variant: true }, orderBy: { createdAt: "desc" }, take: 10 });
  const initial: ProductInput = {
    id: p.id, name: p.name, shortName: p.shortName, category: (isCategory(p.category) ? p.category : "clothing") as ProductInput["category"], kind: p.kind,
    tagline: p.tagline, description: p.description, specs: parseSpecs(p.specs), tags: splitTags(p.tags), ageRange: p.ageRange,
    sizeType: ((SIZE_TYPES as readonly string[]).includes(p.sizeType) ? p.sizeType : "") as ProductInput["sizeType"],
    art: ((ART_STYLES as readonly string[]).includes(p.art) ? p.art : "giftbox") as ProductInput["art"], featured: p.featured, active: p.active,
    variants: p.variants.map((v) => ({ id: v.id, size: v.size, sizeValue: v.sizeValue, color: v.color, colorHex: v.colorHex, priceCents: v.priceCents, stock: v.stock })),
  };
  const demo = isDemoMode();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin/products" className="text-xs text-slate-400 hover:text-white">← Products</Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{p.name}</h1>
        </div>
        <Link href={`/product/${p.slug}`} className="btn-outline">View in store ↗</Link>
      </div>
      {searchParams.saved && <p className="rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">Saved.</p>}
      {searchParams.error && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{searchParams.error}</p>}

      <section className="card p-5">
        <h2 className="mb-1 font-semibold">Quick stock adjustment</h2>
        <p className="mb-4 text-xs text-slate-400">Record stock received (+) or removed (−). Every change is logged.{demo ? " Changes are switched off in the public demo." : ""}</p>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {p.variants.map((v) => (
            <form key={v.id} action={adjustStock} className="flex items-center gap-2 rounded-xl bg-white/[0.03] p-2.5">
              <img src={v.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{[v.size, v.color].filter(Boolean).join(" · ")}</p>
                <p className={`text-xs ${v.stock <= 5 ? "text-amber-300" : "text-slate-400"}`}>{v.stock} in stock</p>
              </div>
              <input type="hidden" name="variantId" value={v.id} />
              <input type="hidden" name="productId" value={p.id} />
              <input name="delta" type="number" placeholder="+10" className="input !w-20 !px-2" aria-label={`Adjust stock for ${v.size} ${v.color}`} required />
              <button className="btn-outline !px-3 text-xs">Apply</button>
            </form>
          ))}
        </div>
        {history.length > 0 && (
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-xs text-slate-400 hover:text-white">Recent stock changes</summary>
            <ul className="mt-2 space-y-1 text-xs text-slate-400">
              {history.map((h) => (
                <li key={h.id}>
                  <span className={h.delta > 0 ? "text-emerald-300" : "text-rose-300"}>{h.delta > 0 ? "+" : ""}{h.delta}</span> · {h.variant.size} {h.variant.color} · {h.reason} · {h.createdAt.toLocaleString("en-US")}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <ProductForm initial={initial} save={saveProduct} />
    </div>
  );
}
