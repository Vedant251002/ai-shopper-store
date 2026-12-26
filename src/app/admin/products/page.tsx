/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { CATEGORY_LABELS } from "@/lib/catalog-config";
import { prisma } from "@/lib/db";
import { shortMoney } from "@/lib/money";

export const metadata = { title: "Products" };

export default async function ProductsAdmin() {
  const products = await prisma.product.findMany({ include: { variants: true, _count: { select: { orderItems: true } } }, orderBy: [{ category: "asc" }, { name: "asc" }] });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-sm text-slate-400">{products.length} products · {products.reduce((s, p) => s + p.variants.length, 0)} variants</p>
        </div>
        <Link href="/admin/products/new" className="btn-primary">+ New product</Link>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3 font-medium">Product</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Price</th>
              <th className="px-5 py-3 font-medium">Stock</th>
              <th className="px-5 py-3 font-medium">Times ordered</th>
              <th className="px-5 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const prices = p.variants.map((v) => v.priceCents);
              const stock = p.variants.reduce((s, v) => s + v.stock, 0);
              const low = p.variants.filter((v) => v.stock <= 2).length;
              return (
                <tr key={p.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                  <td className="px-5 py-3">
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 hover:text-emerald-200">
                      <img src={p.variants[0]?.image} alt="" className="h-10 w-10 rounded-lg border border-white/10 object-cover" />
                      <span className="font-medium">{p.name}</span>
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-slate-400">{CATEGORY_LABELS[p.category as keyof typeof CATEGORY_LABELS] ?? p.category}</td>
                  <td className="px-5 py-3">{Math.min(...prices) === Math.max(...prices) ? shortMoney(prices[0]) : `${shortMoney(Math.min(...prices))}–${shortMoney(Math.max(...prices))}`}</td>
                  <td className="px-5 py-3">
                    {stock}
                    {low > 0 && <span className={`pill ml-2 ${stock === 0 ? "bg-rose-500/15 text-rose-200" : "bg-amber-500/15 text-amber-200"}`}>{stock === 0 ? "Sold out" : `${low} low`}</span>}
                  </td>
                  <td className="px-5 py-3 text-slate-400">{p._count.orderItems}</td>
                  <td className="px-5 py-3">{p.active ? <span className="pill bg-emerald-500/15 text-emerald-200">Live</span> : <span className="pill bg-white/5 text-slate-400">Hidden</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
