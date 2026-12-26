import Link from "next/link";
import { shortMoney } from "@/lib/money";
import { CompareToggle } from "./CompareToggle";
import { ProductImage } from "./ProductImage";
import { Stars } from "./Stars";

export interface ProductCardData {
  slug: string;
  name: string;
  tagline: string;
  rating: number;
  reviewCount: number;
  coldHours: number;
  leakProof: boolean;
  variants: { image: string; priceCents: number; stock: number; colorHex: string; color: string }[];
}

export function ProductCard({ p }: { p: ProductCardData }) {
  const inStock = p.variants.filter((v) => v.stock > 0);
  const from = Math.min(...(inStock.length ? inStock : p.variants).map((v) => v.priceCents));
  const colors = [...new Map(p.variants.map((v) => [v.colorHex, v])).values()];
  const lowStock = inStock.length > 0 && inStock.reduce((s, v) => s + v.stock, 0) <= 10;
  return (
    <Link href={`/product/${p.slug}`} className="card card-hover group flex flex-col overflow-hidden">
      <div className="relative overflow-hidden rounded-t-2xl">
        <ProductImage src={(inStock[0] ?? p.variants[0]).image} alt={p.name} className="transition duration-500 group-hover:scale-105" />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {!inStock.length && <span className="pill bg-rose-500/20 text-rose-200">Out of stock</span>}
          {lowStock && <span className="pill bg-amber-500/20 text-amber-200">Almost gone</span>}
          {p.coldHours >= 24 && <span className="pill bg-cyan-500/15 text-cyan-200">{p.coldHours}h cold</span>}
        </div>
        <div className="absolute right-3 top-3 opacity-0 transition group-hover:opacity-100 max-md:opacity-100">
          <CompareToggle slug={p.slug} compact />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-medium leading-snug text-white">{p.name}</h3>
          <span className="shrink-0 font-semibold text-emerald-300">{inStock.length > 1 || p.variants.length > 1 ? <span className="mr-1 text-xs font-normal text-slate-400">from</span> : null}{shortMoney(from)}</span>
        </div>
        <p className="line-clamp-2 text-sm text-slate-400">{p.tagline}</p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <Stars rating={p.rating} count={p.reviewCount} />
          <div className="flex -space-x-1">
            {colors.slice(0, 5).map((c) => (
              <span key={c.colorHex} title={c.color} className="h-4 w-4 rounded-full border border-black/50 ring-1 ring-white/20" style={{ background: c.colorHex }} />
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}
