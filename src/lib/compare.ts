// Side-by-side comparison used by the compare page and the AI shopper.
import { shortMoney } from "./money";

export interface ComparableProduct {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  coldHours: number;
  hotHours: number;
  weightG: number;
  material: string;
  dishwasherSafe: boolean;
  bpaFree: boolean;
  leakProof: boolean;
  rating: number;
  reviewCount: number;
  variants: { capacityMl: number | null; priceCents: number; stock: number }[];
}

export interface CompareRow {
  key: string;
  label: string;
  values: string[];
  /** Index of the best product for this row, or null when there is no clear winner. */
  best: number | null;
}

type Better = "higher" | "lower" | "true" | null;

function bestIndex(nums: number[], better: Better): number | null {
  if (!better || nums.length < 2) return null;
  const target = better === "lower" ? Math.min(...nums) : Math.max(...nums);
  const winners = nums.filter((n) => n === target).length;
  if (winners !== 1) return null;
  return nums.indexOf(target);
}

export function fromPrice(p: ComparableProduct) {
  const inStock = p.variants.filter((v) => v.stock > 0);
  const pool = inStock.length ? inStock : p.variants;
  return Math.min(...pool.map((v) => v.priceCents));
}

export function sizesLabel(p: ComparableProduct) {
  const caps = [...new Set(p.variants.map((v) => v.capacityMl).filter((c): c is number => !!c))].sort((a, b) => a - b);
  if (!caps.length) return "—";
  return caps.map((c) => (c >= 1000 ? `${c / 1000}L` : `${c}ml`)).join(" / ");
}

export function compareProducts(products: ComparableProduct[]): CompareRow[] {
  const rows: CompareRow[] = [];
  const add = (key: string, label: string, values: string[], nums: number[] | null, better: Better) =>
    rows.push({ key, label, values, best: nums ? bestIndex(nums, better) : null });

  const prices = products.map(fromPrice);
  add("price", "Price from", prices.map(shortMoney), prices, "lower");
  const maxCaps = products.map((p) => Math.max(0, ...p.variants.map((v) => v.capacityMl ?? 0)));
  add("capacity", "Sizes", products.map(sizesLabel), maxCaps, "higher");
  // Price per litre of the largest size: the clearest "best value" figure.
  const perLitre = products.map((p) => {
    const sized = p.variants.filter((v) => v.capacityMl);
    if (!sized.length) return Infinity;
    return Math.min(...sized.map((v) => (v.priceCents / (v.capacityMl as number)) * 1000));
  });
  if (perLitre.some((n) => Number.isFinite(n))) {
    add("value", "Price per litre", perLitre.map((n) => (Number.isFinite(n) ? shortMoney(Math.round(n / 100) * 100) : "—")), perLitre, "lower");
  }
  const cold = products.map((p) => p.coldHours);
  add("cold", "Keeps cold", cold.map((h) => (h ? `${h} hours` : "—")), cold, "higher");
  const hot = products.map((p) => p.hotHours);
  add("hot", "Keeps hot", hot.map((h) => (h ? `${h} hours` : "Not for hot drinks")), hot, "higher");
  const weight = products.map((p) => p.weightG);
  add("weight", "Weight", weight.map((w) => `${w} g`), weight, "lower");
  add("leak", "Leak-proof", products.map((p) => (p.leakProof ? "Yes" : "No")), products.map((p) => (p.leakProof ? 1 : 0)), "true");
  add("dishwasher", "Dishwasher safe", products.map((p) => (p.dishwasherSafe ? "Yes" : "Hand wash")), products.map((p) => (p.dishwasherSafe ? 1 : 0)), "true");
  add("bpa", "BPA free", products.map((p) => (p.bpaFree ? "Yes" : "No")), null, null);
  add("material", "Material", products.map((p) => p.material), null, null);
  const ratings = products.map((p) => p.rating);
  add("rating", "Rating", products.map((p) => `${p.rating.toFixed(1)} ★ (${p.reviewCount})`), ratings, "higher");
  // Yes/no rows only highlight when exactly one product has the feature.
  return rows;
}
