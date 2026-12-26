"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CATEGORY_LABELS } from "@/lib/catalog-data";

const COLORS: [string, string][] = [
  ["black", "#1f2933"], ["white", "#e8eef2"], ["green", "#5cbf6a"], ["blue", "#2f6fb0"], ["pink", "#f58fb7"],
  ["orange", "#f0803c"], ["grey", "#8b95a1"], ["purple", "#a99bd8"], ["yellow", "#f4c542"], ["red", "#c2334d"],
];

export function ShopFilters() {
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
        <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search bottles, mugs…" className="input" />
      </form>
      <div>
        <p className="label">Category</p>
        <div className="flex flex-col gap-1">
          <button className={btn(!params.get("category"))} onClick={() => set("category", null)}>All products</button>
          {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
            <button key={k} className={btn(active("category", k))} onClick={() => set("category", k)}>{label}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">Price</p>
        <div className="flex flex-wrap gap-1.5">
          {[["0-20", "Under $20"], ["20-30", "$20–$30"], ["30-40", "$30–$40"], ["40-999", "$40+"]].map(([v, label]) => (
            <button key={v} className={btn(active("price", v))} onClick={() => set("price", active("price", v) ? null : v)}>{label}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">Capacity</p>
        <div className="flex flex-wrap gap-1.5">
          {[["350", "350ml"], ["500", "500ml"], ["750", "750ml"], ["1000", "1L"]].map(([v, label]) => (
            <button key={v} className={btn(active("capacity", v))} onClick={() => set("capacity", active("capacity", v) ? null : v)}>{label}</button>
          ))}
        </div>
      </div>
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
      {params.toString() && (
        <button className="btn-outline w-full" onClick={() => router.push(path)}>Clear all filters</button>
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
      <option value="cold">Longest cold</option>
      <option value="new">Newest</option>
    </select>
  );
}
