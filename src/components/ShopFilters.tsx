"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CATEGORY_KEYS, CATEGORY_LABELS } from "@/lib/catalog-config";

const COLORS: [string, string][] = [
  ["black", "#1f2933"], ["white", "#e8eef2"], ["grey", "#8b95a1"], ["beige", "#d9ccb4"], ["brown", "#7a5236"], ["green", "#5cbf6a"],
  ["blue", "#2f6fb0"], ["purple", "#a99bd8"], ["pink", "#f58fb7"], ["red", "#c2334d"], ["orange", "#f0803c"], ["yellow", "#f4c542"],
];

export interface FilterGroup {
  key: string;
  label: string;
  options?: [string, string][];
  toggle?: boolean;
}

/** Filters change with the category: sizes for clothing, battery life for electronics, age for toys. */
export function ShopFilters({ priceBuckets, groups }: { priceBuckets: [string, string][]; groups: FilterGroup[] }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  useEffect(() => setQ(params.get("q") ?? ""), [params]);

  function set(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`${path}?${next.toString()}`, { scroll: false });
  }
  function setCategory(value: string | null) {
    // Category-specific filters don't carry over to another category.
    const next = new URLSearchParams();
    for (const k of ["q", "sort", "instock", "color"]) if (params.get(k)) next.set(k, params.get(k)!);
    if (value) next.set("category", value);
    router.push(`${path}?${next.toString()}`, { scroll: false });
  }
  const active = (k: string, v: string) => params.get(k) === v;
  const btn = (on: boolean) => `rounded-lg px-3 py-1.5 text-left text-sm transition ${on ? "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-400/40" : "text-slate-300 hover:bg-white/[0.06]"}`;

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          set("q", q.trim() || null);
        }}
      >
        <label className="label" htmlFor="q">Search</label>
        <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="input" maxLength={80} />
      </form>
      <div>
        <p className="label">Category</p>
        <div className="flex flex-col gap-1">
          <button className={btn(!params.get("category"))} onClick={() => setCategory(null)}>All products</button>
          {CATEGORY_KEYS.map((k) => (
            <button key={k} className={btn(active("category", k))} onClick={() => setCategory(k)}>{CATEGORY_LABELS[k]}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">Price</p>
        <div className="flex flex-wrap gap-1.5">
          {priceBuckets.map(([v, label]) => (
            <button key={v} className={btn(active("price", v))} onClick={() => set("price", active("price", v) ? null : v)}>{label}</button>
          ))}
        </div>
      </div>
      {groups.map((g) => (
        <div key={`${g.key}-${g.label}`}>
          {g.toggle ? (
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input type="checkbox" className="accent-emerald-400" checked={active(g.key, "1")} onChange={(e) => set(g.key, e.target.checked ? "1" : null)} />
              {g.label}
            </label>
          ) : (
            <>
              <p className="label">{g.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {g.options!.map(([v, label]) => (
                  <button key={v} className={btn(active(g.key, v))} onClick={() => set(g.key, active(g.key, v) ? null : v)}>{label}</button>
                ))}
              </div>
            </>
          )}
        </div>
      ))}
      <div>
        <p className="label">Colour</p>
        <div className="flex flex-wrap gap-2">
          {COLORS.map(([name, hex]) => (
            <button
              key={name}
              title={name}
              aria-label={name}
              aria-pressed={active("color", name)}
              onClick={() => set("color", active("color", name) ? null : name)}
              className={`h-7 w-7 rounded-full border-2 transition hover:scale-110 ${active("color", name) ? "border-emerald-300 ring-2 ring-emerald-400/50" : "border-black/40"}`}
              style={{ background: hex }}
            />
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" className="accent-emerald-400" checked={active("instock", "1")} onChange={(e) => set("instock", e.target.checked ? "1" : null)} />
        In stock only
      </label>
      {[...params.keys()].some((k) => k !== "category") && (
        <button className="btn-outline w-full" onClick={() => router.push(params.get("category") ? `${path}?category=${params.get("category")}` : path, { scroll: false })}>Clear filters</button>
      )}
    </div>
  );
}

export function SortSelect() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  return (
    <select
      aria-label="Sort products"
      className="input !w-auto"
      value={params.get("sort") ?? "featured"}
      onChange={(e) => {
        const next = new URLSearchParams(params.toString());
        next.set("sort", e.target.value);
        router.push(`${path}?${next.toString()}`, { scroll: false });
      }}
    >
      <option value="featured">Featured</option>
      <option value="price-asc">Price: low to high</option>
      <option value="price-desc">Price: high to low</option>
      <option value="rating">Top rated</option>
      <option value="new">Newest</option>
    </select>
  );
}
