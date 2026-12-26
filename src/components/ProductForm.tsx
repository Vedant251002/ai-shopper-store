"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProductInput } from "@/app/admin/actions";

const USE_CASES = ["hiking", "gym", "office", "kids", "coffee", "travel", "cycling", "gift"] as const;
const SHAPES = ["bottle", "slim", "sport", "wide", "tumbler", "mug", "kids", "lid", "straws", "sleeve", "kit", "handle"];

type VariantRow = { id?: number; size: string; capacityMl: string; color: string; colorHex: string; price: string; stock: string };

export interface ProductFormValue extends Omit<ProductInput, "variants"> {
  variants: ProductInput["variants"];
}

export function ProductForm({ initial, save }: { initial?: ProductFormValue; save: (input: unknown) => Promise<{ ok: true; id: number } | { ok: false; error: string }> }) {
  const router = useRouter();
  const [p, setP] = useState<Omit<ProductFormValue, "variants">>(
    initial ?? {
      name: "", shortName: "", category: "bottles", tagline: "", description: "", coldHours: 24, hotHours: 12, weightG: 350,
      material: "18/8 stainless steel, double-wall vacuum insulated", dishwasherSafe: true, bpaFree: true, leakProof: true,
      featured: false, active: true, useCases: [], ageRange: null, shape: "bottle",
    },
  );
  const [rows, setRows] = useState<VariantRow[]>(
    (initial?.variants ?? [{ size: "750ml", capacityMl: 750, color: "Glacier White", colorHex: "#e8eef2", priceCents: 2900, stock: 20 }]).map((v) => ({
      id: v.id, size: v.size, capacityMl: v.capacityMl ? String(v.capacityMl) : "", color: v.color, colorHex: v.colorHex, price: (v.priceCents / 100).toFixed(2), stock: String(v.stock),
    })),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof typeof p>(k: K, v: (typeof p)[K]) => setP({ ...p, [k]: v });
  const setRow = (i: number, k: keyof VariantRow, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await save({
      ...p,
      id: initial?.id,
      variants: rows.map((r) => ({
        id: r.id, size: r.size, capacityMl: r.capacityMl ? Number(r.capacityMl) : null, color: r.color, colorHex: r.colorHex,
        priceCents: Math.round(Number(r.price) * 100), stock: Math.trunc(Number(r.stock)),
      })),
    });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    router.push(`/admin/products/${res.id}?saved=1`);
    router.refresh();
  }

  const num = (k: "coldHours" | "hotHours" | "weightG", label: string) => (
    <div>
      <label className="label">{label}</label>
      <input type="number" min={0} className="input" value={p[k]} onChange={(e) => set(k, Number(e.target.value))} />
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="card grid gap-4 p-5 md:grid-cols-2">
        <div><label className="label">Product name</label><input required className="input" value={p.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div><label className="label">Short name (used by the AI shopper)</label><input required className="input" value={p.shortName} onChange={(e) => set("shortName", e.target.value)} /></div>
        <div>
          <label className="label">Category</label>
          <select className="input" value={p.category} onChange={(e) => set("category", e.target.value as typeof p.category)}>
            <option value="bottles">Insulated bottles</option><option value="tumblers">Tumblers & mugs</option><option value="kids">Kids bottles</option><option value="accessories">Accessories</option>
          </select>
        </div>
        <div>
          <label className="label">Illustration style</label>
          <select className="input" value={p.shape} onChange={(e) => set("shape", e.target.value)}>
            {SHAPES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="md:col-span-2"><label className="label">Tagline</label><input required className="input" value={p.tagline} onChange={(e) => set("tagline", e.target.value)} /></div>
        <div className="md:col-span-2"><label className="label">Description</label><textarea required rows={3} className="input" value={p.description} onChange={(e) => set("description", e.target.value)} /></div>
      </section>

      <section className="card grid gap-4 p-5 md:grid-cols-3">
        <h2 className="font-semibold md:col-span-3">Specifications</h2>
        {num("coldHours", "Keeps cold (hours)")}
        {num("hotHours", "Keeps hot (hours)")}
        {num("weightG", "Weight (grams)")}
        <div className="md:col-span-2"><label className="label">Material</label><input className="input" value={p.material} onChange={(e) => set("material", e.target.value)} /></div>
        <div><label className="label">Age range (kids only)</label><input className="input" placeholder="3–10 years" value={p.ageRange ?? ""} onChange={(e) => set("ageRange", e.target.value || null)} /></div>
        <div className="flex flex-wrap gap-4 text-sm md:col-span-3">
          {(["dishwasherSafe", "bpaFree", "leakProof", "featured", "active"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2">
              <input type="checkbox" className="accent-emerald-400" checked={p[k]} onChange={(e) => set(k, e.target.checked)} />
              {{ dishwasherSafe: "Dishwasher safe", bpaFree: "BPA free", leakProof: "Leak-proof", featured: "Featured on home page", active: "Visible in store" }[k]}
            </label>
          ))}
        </div>
        <div className="md:col-span-3">
          <p className="label">Good for (helps the AI shopper recommend it)</p>
          <div className="flex flex-wrap gap-2">
            {USE_CASES.map((u) => {
              const on = p.useCases.includes(u);
              return (
                <button type="button" key={u} onClick={() => set("useCases", on ? p.useCases.filter((x) => x !== u) : [...p.useCases, u])} className={`rounded-lg px-3 py-1.5 text-sm ${on ? "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-400/40" : "bg-white/[0.04] text-slate-300"}`}>
                  {u}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="card overflow-x-auto p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Variants, prices and stock</h2>
          <button type="button" className="btn-outline text-xs" onClick={() => setRows([...rows, { size: "750ml", capacityMl: "750", color: "", colorHex: "#34d399", price: "", stock: "0" }])}>+ Add variant</button>
        </div>
        <table className="w-full min-w-[720px] text-sm">
          <thead><tr className="text-left text-xs text-slate-400"><th className="p-2 font-medium">Size label</th><th className="p-2 font-medium">Capacity (ml)</th><th className="p-2 font-medium">Colour name</th><th className="p-2 font-medium">Colour</th><th className="p-2 font-medium">Price ($)</th><th className="p-2 font-medium">Stock</th><th /></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td className="p-1.5"><input required className="input" value={r.size} onChange={(e) => setRow(i, "size", e.target.value)} /></td>
                <td className="p-1.5"><input type="number" min={0} className="input" value={r.capacityMl} onChange={(e) => setRow(i, "capacityMl", e.target.value)} /></td>
                <td className="p-1.5"><input required className="input" value={r.color} onChange={(e) => setRow(i, "color", e.target.value)} /></td>
                <td className="p-1.5"><input type="color" className="h-9 w-14 cursor-pointer rounded-lg border border-white/10 bg-transparent" value={r.colorHex} onChange={(e) => setRow(i, "colorHex", e.target.value)} aria-label="Colour" /></td>
                <td className="p-1.5"><input required type="number" min={0.5} step={0.01} className="input" value={r.price} onChange={(e) => setRow(i, "price", e.target.value)} /></td>
                <td className="p-1.5"><input required type="number" min={0} className="input" value={r.stock} onChange={(e) => setRow(i, "stock", e.target.value)} /></td>
                <td className="p-1.5"><button type="button" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, j) => j !== i))} className="btn-ghost text-xs text-rose-300">Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {error && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p>}
      <div className="flex gap-3">
        <button disabled={saving} className="btn-primary !px-6">{saving ? "Saving…" : "Save product"}</button>
        <button type="button" onClick={() => router.back()} className="btn-outline">Cancel</button>
      </div>
    </form>
  );
}
