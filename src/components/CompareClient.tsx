"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CATEGORY_LABELS } from "@/lib/catalog-config";
import { addToCart, setCompare, useCompare } from "@/lib/client-store";

/** Keeps the saved compare list in step with the page, or loads it when the URL has none. */
export function CompareSync({ slugs, hasParam }: { slugs: string[]; hasParam: boolean }) {
  const router = useRouter();
  const saved = useCompare();
  useEffect(() => {
    if (hasParam) setCompare(slugs);
    else if (saved.length) router.replace(`/compare?items=${saved.join(",")}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slugs.join(",")]);
  return null;
}

export function AddVariantButton({ variantId, disabled }: { variantId: number | null; disabled?: boolean }) {
  const [added, setAdded] = useState(false);
  return (
    <button
      disabled={disabled || !variantId}
      onClick={() => {
        if (!variantId) return;
        addToCart(variantId, 1);
        setAdded(true);
        setTimeout(() => setAdded(false), 1800);
      }}
      className="btn-primary w-full !py-2 text-xs"
    >
      {disabled || !variantId ? "Out of stock" : added ? "Added ✓" : "Add to cart"}
    </button>
  );
}

export function CompareAddSelect({ options, current }: { options: { slug: string; name: string; category?: string }[]; current: string[] }) {
  const router = useRouter();
  const left = options.filter((o) => !current.includes(o.slug));
  const groups = [...new Set(left.map((o) => o.category ?? ""))];
  return (
    <select
      className="input"
      value=""
      aria-label="Add a product to compare"
      onChange={(e) => e.target.value && router.push(`/compare?items=${[...current, e.target.value].slice(-3).join(",")}`)}
    >
      <option value="">+ Add a product…</option>
      {groups.length > 1
        ? groups.map((g) => (
            <optgroup key={g} label={CATEGORY_LABELS[g as keyof typeof CATEGORY_LABELS] ?? "Products"}>
              {left.filter((o) => (o.category ?? "") === g).map((o) => (
                <option key={o.slug} value={o.slug}>{o.name}</option>
              ))}
            </optgroup>
          ))
        : left.map((o) => (
            <option key={o.slug} value={o.slug}>{o.name}</option>
          ))}
    </select>
  );
}
