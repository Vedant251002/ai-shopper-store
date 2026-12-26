// Side-by-side comparison used by the compare page and the AI shopper. The
// rows come from the products' own category specifications, so a laptop is
// compared on screen, memory and battery, and a pan on non-stick and induction.
import { CATEGORY_SPECS, formatSpec, isCategory, parseSpecs, SPECS, type Specs } from "./catalog-config";
import { shortMoney } from "./money";

export interface ComparableProduct {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  category: string;
  specs: Specs | string;
  sizeType?: string;
  rating: number;
  reviewCount: number;
  variants: { size: string; sizeValue?: number | null; priceCents: number; stock: number }[];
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
  const valid = nums.filter((n) => Number.isFinite(n));
  if (valid.length < 2) return null;
  const target = better === "lower" ? Math.min(...valid) : Math.max(...valid);
  if (nums.filter((n) => n === target).length !== 1) return null;
  return nums.indexOf(target);
}

export function fromPrice(p: { variants: { priceCents: number; stock: number }[] }) {
  const inStock = p.variants.filter((v) => v.stock > 0);
  const pool = inStock.length ? inStock : p.variants;
  return Math.min(...pool.map((v) => v.priceCents));
}

export function sizesLabel(p: ComparableProduct) {
  const sizes = [...new Set(p.variants.map((v) => v.size))].filter((s) => s !== "One size");
  if (!sizes.length) return "One size";
  if (sizes.length > 4) return `${sizes[0]} – ${sizes[sizes.length - 1]}`;
  return sizes.join(" / ");
}

function specsOf(p: ComparableProduct): Specs {
  return typeof p.specs === "string" ? parseSpecs(p.specs) : p.specs;
}

/** Spec keys to compare: the first product's category order, then any others they share. */
function compareKeys(products: ComparableProduct[]) {
  const specs = products.map(specsOf);
  const order: string[] = [];
  for (const p of products) {
    if (isCategory(p.category)) for (const k of CATEGORY_SPECS[p.category]) if (!order.includes(k)) order.push(k);
  }
  const sameCategory = products.every((p) => p.category === products[0].category);
  // Within one category, show a row if any product has the spec. Across
  // categories, only rows that at least two products have make sense.
  return order.filter((k) => {
    const n = specs.filter((s) => s[k] !== undefined && s[k] !== "").length;
    return sameCategory ? n >= 1 : n >= 2;
  });
}

export function compareProducts(products: ComparableProduct[]): CompareRow[] {
  const rows: CompareRow[] = [];
  const add = (key: string, label: string, values: string[], nums: number[] | null, better: Better) =>
    rows.push({ key, label, values, best: nums ? bestIndex(nums, better) : null });

  const prices = products.map(fromPrice);
  add("price", "Price from", prices.map(shortMoney), prices, "lower");
  if (products.some((p) => p.variants.some((v) => v.size !== "One size"))) add("sizes", "Sizes", products.map(sizesLabel), null, null);

  // Price per litre is the clearest "best value" figure for drinkware.
  if (products.every((p) => p.sizeType === "ml" && p.category === "sports")) {
    const perLitre = products.map((p) => Math.min(...p.variants.filter((v) => v.sizeValue).map((v) => (v.priceCents / (v.sizeValue as number)) * 1000)));
    add("value", "Price per litre", perLitre.map((n) => (Number.isFinite(n) ? shortMoney(Math.round(n / 100) * 100) : "—")), perLitre, "lower");
  }

  const specs = products.map(specsOf);
  for (const key of compareKeys(products)) {
    const def = SPECS[key];
    if (!def) continue;
    const values = specs.map((s) => formatSpec(key, s[key]));
    if (def.type === "number") {
      const nums = specs.map((s) => (typeof s[key] === "number" ? (s[key] as number) : def.better === "lower" ? Infinity : -Infinity));
      add(key, def.label, values, nums, def.better ?? null);
    } else if (def.type === "bool") {
      // Yes/no rows only highlight when exactly one product has the feature.
      add(key, def.label, values, specs.map((s) => (s[key] === true ? 1 : 0)), "true");
    } else {
      add(key, def.label, values, null, null);
    }
  }
  const ratings = products.map((p) => p.rating);
  add("rating", "Rating", products.map((p) => `${p.rating.toFixed(1)} ★ (${p.reviewCount})`), ratings, "higher");
  return rows;
}
