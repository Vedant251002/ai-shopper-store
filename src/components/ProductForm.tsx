"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProductInput } from "@/app/admin/actions";
import { ART_STYLES, CATEGORY_KEYS, CATEGORY_LABELS, CATEGORY_SPECS, SIZE_TYPES, SPECS, type CategoryKey, type SpecValue } from "@/lib/catalog-config";

const COMMON_TAGS = ["gift", "unisex", "men", "women", "teen", "running", "gym", "yoga", "hiking", "camping", "cycling", "travel", "commute", "office", "school", "gaming", "cooking", "coffee", "sleep", "beach", "winter", "rain", "housewarming", "birthday", "christmas", "stocking"];
const SIZE_TYPE_LABEL: Record<string, string> = { "": "One size / no sizes", letter: "Clothing sizes (XS–XXL)", shoe: "Shoe sizes (US)", waist: "Waist sizes", ml: "Millilitres", L: "Litres", GB: "Storage (GB)", in: "Laptop size (inch)", diameter: "Diameter (inch)", lb: "Weight (lb)", bed: "Bed sizes", toy: "Toy sizes" };

type VariantRow = { id?: number; size: string; sizeValue: string; color: string; colorHex: string; price: string; stock: string };

export type ProductFormValue = ProductInput;

const BLANK: Omit<ProductFormValue, "variants"> = {
  name: "", shortName: "", category: "clothing", kind: "", tagline: "", description: "", specs: {}, tags: [], ageRange: null, sizeType: "", art: "giftbox", featured: false, active: true,
};

/** Product editor. Specification fields follow the chosen category. */
export function ProductForm({ initial, save }: { initial?: ProductFormValue; save: (input: unknown) => Promise<{ ok: true; id: number } | { ok: false; error: string }> }) {
  const router = useRouter();
  const [p, setP] = useState<Omit<ProductFormValue, "variants">>(initial ? { ...initial } : BLANK);
  const [tagText, setTagText] = useState((initial?.tags ?? []).join(", "));
  const [rows, setRows] = useState<VariantRow[]>(
    (initial?.variants ?? [{ size: "One size", sizeValue: null, color: "", colorHex: "#34d399", priceCents: 2900, stock: 20 }]).map((v) => ({
      id: v.id, size: v.size, sizeValue: v.sizeValue == null ? "" : String(v.sizeValue), color: v.color, colorHex: v.colorHex, price: (v.priceCents / 100).toFixed(2), stock: String(v.stock),
    })),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof typeof p>(k: K, v: (typeof p)[K]) => setP({ ...p, [k]: v });
  const setSpec = (k: string, v: SpecValue | undefined) => {
    const next = { ...p.specs };
    if (v === undefined || v === "") delete next[k];
    else next[k] = v;
    set("specs", next);
  };
  const setRow = (i: number, k: keyof VariantRow, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const tags = tagText.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await save({
      ...p,
      tags,
      id: initial?.id,
      variants: rows.map((r) => ({
        id: r.id, size: r.size, sizeValue: r.sizeValue === "" ? null : Number(r.sizeValue), color: r.color, colorHex: r.colorHex,
        priceCents: Math.round(Number(r.price) * 100), stock: Number(r.stock),
      })),
    });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    router.push(`/admin/products/${res.id}?saved=1`);
    router.refresh();
  }

  const specKeys = CATEGORY_SPECS[p.category as CategoryKey] ?? [];

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="card grid gap-4 p-5 md:grid-cols-2">
        <div><label className="label">Product name</label><input required maxLength={80} className="input" value={p.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div><label className="label">Short name (used by the AI shopper)</label><input required maxLength={30} className="input" value={p.shortName} onChange={(e) => set("shortName", e.target.value)} /></div>
        <div>
          <label className="label">Category</label>
          <select className="input" value={p.category} onChange={(e) => set("category", e.target.value as CategoryKey)}>
            {CATEGORY_KEYS.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
          </select>
        </div>
        <div><label className="label">Kind of product (e.g. running-shoes, headphones)</label><input maxLength={30} className="input" value={p.kind} onChange={(e) => set("kind", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} /></div>
        <div>
          <label className="label">Illustration style</label>
          <select className="input" value={p.art} onChange={(e) => set("art", e.target.value as typeof p.art)}>
            {ART_STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div><label className="label">Age range (kids products)</label><input className="input" maxLength={30} placeholder="6–12 years" value={p.ageRange ?? ""} onChange={(e) => set("ageRange", e.target.value || null)} /></div>
        <div className="md:col-span-2"><label className="label">Tagline</label><input required maxLength={120} className="input" value={p.tagline} onChange={(e) => set("tagline", e.target.value)} /></div>
        <div className="md:col-span-2"><label className="label">Description</label><textarea required rows={3} maxLength={2000} className="input" value={p.description} onChange={(e) => set("description", e.target.value)} /></div>
      </section>

      <section className="card grid gap-4 p-5 md:grid-cols-3">
        <div className="md:col-span-3">
          <h2 className="font-semibold">Specifications for {CATEGORY_LABELS[p.category as CategoryKey]?.toLowerCase()}</h2>
          <p className="text-xs text-slate-400">The AI shopper, filters and comparisons use these. Leave a field empty if it doesn&apos;t apply.</p>
        </div>
        {specKeys.map((k) => {
          const def = SPECS[k];
          const v = p.specs[k];
          if (def.type === "bool")
            return (
              <div key={k}>
                <label className="label">{def.label}</label>
                <select className="input" value={v === true ? "yes" : v === false ? "no" : ""} onChange={(e) => setSpec(k, e.target.value === "yes" ? true : e.target.value === "no" ? false : undefined)}>
                  <option value="">—</option><option value="yes">Yes</option><option value="no">No</option>
                </select>
              </div>
            );
          if (def.type === "number")
            return (
              <div key={k}>
                <label className="label">{def.label}{def.unit ? ` (${def.unit === "h" ? "hours" : def.unit})` : ""}</label>
                <input type="number" min={0} step="any" className="input" value={typeof v === "number" ? v : ""} onChange={(e) => setSpec(k, e.target.value === "" ? undefined : Number(e.target.value))} />
              </div>
            );
          return (
            <div key={k} className="md:col-span-1">
              <label className="label">{def.label}</label>
              <input className="input" maxLength={120} value={typeof v === "string" ? v : ""} onChange={(e) => setSpec(k, e.target.value)} />
            </div>
          );
        })}
        <div className="md:col-span-3">
          <label className="label">Good for and suitable for (comma separated; helps the AI shopper recommend it)</label>
          <input className="input" value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="gift, running, travel" />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {COMMON_TAGS.map((t) => {
              const on = tags.includes(t);
              return (
                <button type="button" key={t} onClick={() => setTagText((on ? tags.filter((x) => x !== t) : [...tags, t]).join(", "))} className={`rounded-lg px-2.5 py-1 text-xs ${on ? "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-400/40" : "bg-white/[0.04] text-slate-300"}`}>
                  {t}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 text-sm md:col-span-3">
          {(["featured", "active"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2">
              <input type="checkbox" className="accent-emerald-400" checked={p[k]} onChange={(e) => set(k, e.target.checked)} />
              {{ featured: "Featured on home page", active: "Visible in store" }[k]}
            </label>
          ))}
        </div>
      </section>

      <section className="card overflow-x-auto p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Variants, prices and stock</h2>
          <div className="flex items-center gap-2">
            <select className="input !w-auto text-xs" value={p.sizeType} onChange={(e) => set("sizeType", e.target.value as typeof p.sizeType)} aria-label="How sizes are measured">
              {SIZE_TYPES.map((s) => <option key={s} value={s}>{SIZE_TYPE_LABEL[s] ?? s}</option>)}
            </select>
            <button type="button" className="btn-outline text-xs" onClick={() => setRows([...rows, { size: "One size", sizeValue: "", color: "", colorHex: "#34d399", price: "", stock: "0" }])}>+ Add variant</button>
          </div>
        </div>
        <table className="w-full min-w-[760px] text-sm">
          <thead><tr className="text-left text-xs text-slate-400"><th className="p-2 font-medium">Size label</th><th className="p-2 font-medium">Size number</th><th className="p-2 font-medium">Colour name</th><th className="p-2 font-medium">Colour</th><th className="p-2 font-medium">Price ($)</th><th className="p-2 font-medium">Stock</th><th /></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td className="p-1.5"><input required maxLength={30} className="input" value={r.size} onChange={(e) => setRow(i, "size", e.target.value)} /></td>
                <td className="p-1.5"><input type="number" min={0} step="any" className="input" value={r.sizeValue} onChange={(e) => setRow(i, "sizeValue", e.target.value)} aria-label="Size as a number, used for bigger and smaller" /></td>
                <td className="p-1.5"><input maxLength={40} className="input" value={r.color} onChange={(e) => setRow(i, "color", e.target.value)} /></td>
                <td className="p-1.5"><input type="color" className="h-9 w-14 cursor-pointer rounded-lg border border-white/10 bg-transparent" value={r.colorHex} onChange={(e) => setRow(i, "colorHex", e.target.value)} aria-label="Colour" /></td>
                <td className="p-1.5"><input required type="number" min={0.5} step={0.01} className="input" value={r.price} onChange={(e) => setRow(i, "price", e.target.value)} /></td>
                <td className="p-1.5"><input required type="number" min={0} className="input" value={r.stock} onChange={(e) => setRow(i, "stock", e.target.value)} /></td>
                <td className="p-1.5"><button type="button" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, j) => j !== i))} className="btn-ghost text-xs text-rose-300">Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {error && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200" role="alert">{error}</p>}
      <div className="flex gap-3">
        <button disabled={saving} className="btn-primary !px-6">{saving ? "Saving…" : "Save product"}</button>
        <button type="button" onClick={() => router.back()} className="btn-outline">Cancel</button>
      </div>
    </form>
  );
}
