"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useMemo, useState } from "react";
import { addToCart } from "@/lib/client-store";
import { formatMoney } from "@/lib/money";
import { CompareToggle } from "./CompareToggle";

export interface BuyVariant {
  id: number;
  size: string;
  color: string;
  colorHex: string;
  priceCents: number;
  stock: number;
  image: string;
}

export function ProductBuyBox({ slug, name, variants, sizeLabel = "Size", children }: { slug: string; name: string; variants: BuyVariant[]; sizeLabel?: string; children?: React.ReactNode }) {
  const sizes = useMemo(() => [...new Set(variants.map((v) => v.size))], [variants]);
  const colors = useMemo(() => [...new Map(variants.map((v) => [v.color, v])).values()], [variants]);
  const showColors = colors.length > 1 || (colors.length === 1 && !!colors[0].color);
  const firstInStock = variants.find((v) => v.stock > 0) ?? variants[0];
  const [size, setSize] = useState(firstInStock.size);
  const [color, setColor] = useState(firstInStock.color);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = variants.find((x) => x.size === size && x.color === color) ?? variants.find((x) => x.size === size) ?? variants[0];
  const out = v.stock <= 0;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="card overflow-hidden">
        <img key={v.image} src={v.image} alt={v.color ? `${name} in ${v.color}` : name} className="aspect-square w-full animate-rise object-cover" />
      </div>
      <div className="space-y-6">
        {children}
        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-semibold text-emerald-300">{formatMoney(v.priceCents)}</span>
          {out ? (
            <span className="pill bg-rose-500/15 text-rose-200">Out of stock</span>
          ) : v.stock <= 5 ? (
            <span className="pill bg-amber-500/15 text-amber-200">Only {v.stock} left</span>
          ) : (
            <span className="pill bg-emerald-500/15 text-emerald-200">In stock</span>
          )}
        </div>

        {sizes.length > 1 || sizes[0] !== "One size" ? (
          <div>
            <p className="label">{sizeLabel}</p>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => {
                const any = variants.some((x) => x.size === s && x.stock > 0);
                return (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`rounded-xl border px-4 py-2 text-sm transition ${s === size ? "border-emerald-400/70 bg-emerald-400/15 text-emerald-100" : "border-white/15 text-slate-300 hover:border-white/30"} ${any ? "" : "opacity-50 line-through"}`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {showColors && (
        <div>
          <p className="label">
            Colour: <span className="text-slate-200">{color}</span>
          </p>
          <div className="flex flex-wrap gap-2.5">
            {colors.map((c) => {
              const stock = variants.find((x) => x.size === size && x.color === c.color)?.stock ?? 0;
              return (
                <button
                  key={c.color}
                  title={`${c.color}${stock ? "" : " (out of stock)"}`}
                  aria-label={c.color}
                  aria-pressed={c.color === color}
                  onClick={() => setColor(c.color)}
                  className={`relative h-9 w-9 rounded-full border-2 transition hover:scale-110 ${c.color === color ? "border-emerald-300 ring-2 ring-emerald-400/50 ring-offset-2 ring-offset-[#060912]" : "border-black/40"}`}
                  style={{ background: c.colorHex }}
                >
                  {!stock && <span className="absolute inset-0 m-auto h-0.5 w-8 rotate-45 rounded bg-rose-400" />}
                </button>
              );
            })}
          </div>
        </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-xl border border-white/15">
            <button className="px-3 py-2 text-slate-300 hover:text-white" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button>
            <span className="w-8 text-center text-sm" aria-live="polite">{qty}</span>
            <button className="px-3 py-2 text-slate-300 hover:text-white" onClick={() => setQty(Math.min(Math.max(1, v.stock), 20, qty + 1))} aria-label="Increase quantity">+</button>
          </div>
          <button
            disabled={out}
            onClick={() => {
              addToCart(v.id, qty);
              setAdded(true);
              setTimeout(() => setAdded(false), 2000);
            }}
            className="btn-primary flex-1 !py-3 text-base"
          >
            {out ? "Out of stock" : added ? "Added to cart ✓" : "Add to cart"}
          </button>
        </div>
        {added && (
          <Link href="/cart" className="block text-sm text-emerald-300 hover:text-emerald-200">
            View cart and check out →
          </Link>
        )}
        <div className="flex items-center gap-3">
          <CompareToggle slug={slug} />
          <span className="text-xs text-slate-500">Add up to 3 products to compare side by side.</span>
        </div>
      </div>
    </div>
  );
}
