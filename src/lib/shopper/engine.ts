// The AI shopper's built-in engine. It reads a plain-English request, picks
// products from the real catalog by their specs, stock and price, and writes a
// short answer. It needs no outside service, so it always works.
import { z } from "zod";
import { compareProducts, type CompareRow } from "../compare";
import { shortMoney } from "../money";
import { POLICIES } from "../policies";

export interface CatalogVariant {
  id: number;
  size: string;
  capacityMl: number | null;
  color: string;
  colorHex: string;
  priceCents: number;
  stock: number;
  image: string;
}

export interface CatalogProduct {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  category: string;
  tagline: string;
  coldHours: number;
  hotHours: number;
  weightG: number;
  material: string;
  dishwasherSafe: boolean;
  bpaFree: boolean;
  leakProof: boolean;
  useCases: string[];
  ageRange: string | null;
  rating: number;
  reviewCount: number;
  variants: CatalogVariant[];
}

export const querySchema = z.object({
  maxCents: z.number().int().positive().optional(),
  minCents: z.number().int().nonnegative().optional(),
  minCapacity: z.number().int().positive().optional(),
  maxCapacity: z.number().int().positive().optional(),
  targetCapacity: z.number().int().positive().optional(),
  useCases: z.array(z.string().max(20)).max(8).default([]),
  coldAllDay: z.boolean().optional(),
  cold: z.boolean().optional(),
  hot: z.boolean().optional(),
  leakProof: z.boolean().optional(),
  dishwasher: z.boolean().optional(),
  light: z.boolean().optional(),
  gift: z.boolean().optional(),
  cheapest: z.boolean().optional(),
  kids: z.boolean().optional(),
  age: z.number().int().min(0).max(18).optional(),
  category: z.enum(["bottles", "tumblers", "kids", "accessories"]).optional(),
  features: z.array(z.string().max(20)).max(8).optional(),
  words: z.array(z.string().max(30)).max(12).optional(),
  colors: z.array(z.string().max(20)).max(5).default([]),
  excludeIds: z.array(z.number().int()).max(30).default([]),
});
export type Query = z.infer<typeof querySchema>;

export const contextSchema = z.object({
  lastProductIds: z.array(z.number().int()).max(5).default([]),
  lastQuery: querySchema.optional(),
  pendingOrderNumber: z.string().max(20).optional(),
  email: z.string().max(120).optional(),
});
export type ShopperContext = z.infer<typeof contextSchema>;

export interface ProductCard {
  productId: number;
  variantId: number;
  slug: string;
  name: string;
  variantLabel: string;
  image: string;
  priceCents: number;
  rating: number;
  reason: string;
}

export interface OrderSummary {
  number: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  totalCents: number;
  itemCount: number;
  items: string[];
}

export type Intent = "greeting" | "thanks" | "recommend" | "followup" | "compare" | "product" | "order" | "policy" | "no_match" | "unknown";

export interface ShopperReply {
  reply: string;
  cards: ProductCard[];
  chips: string[];
  compare?: { products: { name: string; slug: string }[]; rows: CompareRow[] };
  order?: OrderSummary;
  intent: Intent;
  answered: boolean;
  context: ShopperContext;
}

export interface EngineDeps {
  lookupOrder?: (number: string, email: string) => Promise<OrderSummary | null>;
}

// ---------------------------------------------------------------- parsing

const USE_CASES: Record<string, RegExp> = {
  hiking: /\b(hik(e|es|ing|er|ers)|trails?|trek(king)?|camp(ing|site)?|outdoors?|mountains?|backpack(ing)?)\b/,
  gym: /\b(gym|work ?outs?|training|exercis(e|ing)|sports?|fitness|running|runs?|crossfit|yoga|practice)\b/,
  office: /\b(office|desk|at work|for work|meetings?|workplace)\b/,
  kids: /\b(kids?|child(ren)?|son|daughter|toddlers?|bab(y|ies)|school|little ones?|boy|girl|nephew|niece|year[- ]?olds?|yr[- ]?olds?|years? old)\b/,
  coffee: /\b(coffee|tea|latte|espresso|cappuccino|hot drinks?|soup)\b/,
  travel: /\b(travel(l?ing)?|trips?|commut(e|ing)|car|flights?|plane|road ?trips?|vacation|holidays?|picnics?)\b/,
  cycling: /\b(cycl(e|ing|ist)|bikes?|biking|bicycles?|ride|riding)\b/,
};

const USE_CASE_PHRASE: Record<string, string> = {
  hiking: "hiking",
  gym: "the gym",
  office: "the office",
  kids: "kids",
  coffee: "coffee and tea",
  travel: "travel",
  cycling: "cycling",
};

export const COLOR_FAMILIES: Record<string, string[]> = {
  black: ["black", "midnight", "charcoal"],
  white: ["white", "glacier", "frost"],
  green: ["green", "sage", "forest", "dino", "lime", "seafoam"],
  blue: ["blue", "navy", "ocean", "sky"],
  pink: ["pink", "blush", "bubblegum", "rose"],
  orange: ["orange", "sunset", "copper", "terracotta"],
  grey: ["grey", "gray", "slate", "titanium", "steel", "silver"],
  purple: ["purple", "lavender", "galaxy", "violet", "lilac"],
  yellow: ["yellow", "sunny", "gold"],
  red: ["red", "crimson", "coral"],
  brown: ["brown", "espresso", "copper"],
  beige: ["beige", "sand", "oat", "cream", "tan"],
};

/** Distinctive features matched against product names and taglines. */
const FEATURE_WORDS = ["chug", "straw", "handle", "wide mouth", "flip", "squeez", "button", "ceramic", "titanium", "slim", "loop", "swing", "clean", "brush"];

function norm(s: string) {
  return s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
}

function dollars(s: string) {
  return Math.round(parseFloat(s) * 100);
}

export function parseBudget(text: string): { maxCents?: number; minCents?: number } {
  const t = norm(text);
  let m = t.match(/between \$?\s*(\d+(?:\.\d+)?)\s*(?:and|-|to)\s*\$?\s*(\d+(?:\.\d+)?)/);
  if (m) return { minCents: dollars(m[1]), maxCents: dollars(m[2]) };
  m = t.match(/\$?\s*(\d+(?:\.\d+)?)\s*(?:-|to)\s*\$\s*(\d+(?:\.\d+)?)/);
  if (m) return { minCents: dollars(m[1]), maxCents: dollars(m[2]) };
  m = t.match(/\b(?:under|below|less than|cheaper than|max(?:imum)?|up to|no more than|within|at most|not over|not more than|budget(?: is| of)?|spend(?:ing)?)\s*(?:of\s*|about\s*|around\s*)?\$?\s*(\d+(?:\.\d+)?)/);
  if (m) return { maxCents: dollars(m[1]) };
  m = t.match(/\b(?:around|about|roughly)\s*\$\s*(\d+(?:\.\d+)?)/);
  if (m) return { maxCents: Math.round(dollars(m[1]) * 1.1) };
  m = t.match(/\$\s*(\d+(?:\.\d+)?)/);
  if (m) return { maxCents: dollars(m[1]) };
  m = t.match(/\b(\d+(?:\.\d+)?)\s*(?:dollars|bucks|usd)\b/);
  if (m) return { maxCents: dollars(m[1]) };
  return {};
}

export function parseCapacity(text: string): { targetCapacity?: number; minCapacity?: number; maxCapacity?: number } {
  const t = norm(text);
  const m = t.match(/\b(\d+(?:\.\d+)?)\s*(ml|milli ?lit(?:er|re)s?|l|lit(?:er|re)s?|oz|ounces?)\b/);
  if (m) {
    const n = parseFloat(m[1]);
    const unit = m[2];
    let ml = unit.startsWith("m") ? n : unit === "l" || unit.startsWith("lit") ? n * 1000 : n * 29.57;
    ml = Math.round(ml);
    if (ml >= 100 && ml <= 5000) return { targetCapacity: ml };
  }
  if (/\b(big|bigger|large|larger|huge|lots of water|biggest|largest)\b/.test(t)) return { minCapacity: 1000 };
  if (/\b(small|compact|mini|tiny|smallest)\b/.test(t)) return { maxCapacity: 500 };
  return {};
}

export function parseColors(text: string): string[] {
  const t = norm(text);
  const found: string[] = [];
  for (const [family, words] of Object.entries(COLOR_FAMILIES)) {
    if (words.some((w) => new RegExp(`\\b${w}\\b`).test(t))) found.push(family);
  }
  return found;
}

export function parseQuery(text: string): Query {
  const t = norm(text);
  const q: Query = { useCases: [], colors: [], excludeIds: [], ...parseBudget(t), ...parseCapacity(t) };
  const features = FEATURE_WORDS.filter((f) => new RegExp(`\\b${f}`).test(t));
  if (features.length) q.features = features.slice(0, 8);
  const words = t.split(/[^a-z]+/).filter((w) => w.length >= 4).slice(0, 12);
  if (words.length) q.words = words;
  for (const [uc, re] of Object.entries(USE_CASES)) if (re.test(t)) q.useCases.push(uc);

  const age = t.match(/\b(\d{1,2})\s*(?:-|\s)?(?:years?|yrs?)[- ]?olds?\b/) ?? t.match(/\b(?:aged?|ages)\s*(\d{1,2})\b/);
  if (age && Number(age[1]) <= 16) {
    q.age = Number(age[1]);
    if (!q.useCases.includes("kids")) q.useCases.push("kids");
  }
  if (/\b(toddler|baby)\b/.test(t) && q.age === undefined) q.age = 2;
  if (q.useCases.includes("kids")) q.kids = true;

  if (/\b(all|whole|full|entire) day\b|\b24 ?(h|hrs?|hours?)\b|\b36 ?(h|hours?)\b|\b48 ?(h|hours?)\b|overnight|ice[- ]cold|still cold|stays? cold all|two days|2 days/.test(t)) q.coldAllDay = true;
  if (/\bhot (day|days|weather|summer|climate)\b|\bin the heat\b|\bheatwave\b/.test(t)) q.cold = true;
  else if (/\b(hot|warm)\b|\b(coffee|tea|latte|soup|cocoa)\b/.test(t)) q.hot = true;
  if (/\b(cold|chilled|icy|ice)\b/.test(t)) q.cold = true;
  if (/\bleak|\bspill|won'?t leak|doesn'?t leak|no leaks|drip/.test(t)) q.leakProof = true;
  if (/dishwasher/.test(t)) q.dishwasher = true;
  if (/\b(cheapest|least expensive|lowest price|most affordable|inexpensive|on a budget)\b/.test(t)) q.cheapest = true;
  if (/\b(light ?weight|lightest|ultra ?light|light(?! blue| green| pink| grey| gray)|lighter|not heavy|weighs? less|featherweight)\b/.test(t)) q.light = true;
  if (/\b(gifts?|present|birthday|christmas|holiday gift|stocking|secret santa|anniversary|for my (dad|mom|mum|father|mother|wife|husband|friend|boss|partner|girlfriend|boyfriend|sister|brother|teacher))\b/.test(t)) q.gift = true;

  const strongAccessory = /\b(brush(es)?|cleaning|sleeves?|carabiner|paracord|accessor(y|ies)|straw set|spare lid|replacement lid)\b/.test(t);
  const accessoryWord = /\b(lids?|straws?|handles?|kit|cap)\b/.test(t);
  const vesselWord = /\b(bottles?|tumblers?|mugs?|cups?|flasks?|jugs?|growlers?)\b/.test(t);
  if (q.kids) q.category = "kids";
  else if (strongAccessory || (accessoryWord && !vesselWord)) q.category = "accessories";
  else if (/\b(tumblers?|mugs?|cups?)\b/.test(t)) q.category = "tumblers";
  else if (/\bbottles?\b/.test(t) && !q.gift) q.category = "bottles";
  q.colors = parseColors(t);
  return q;
}

function hasSignals(q: Query) {
  return !!(
    q.maxCents || q.minCents || q.targetCapacity || q.minCapacity || q.maxCapacity || q.useCases.length || q.coldAllDay || q.cold ||
    q.hot || q.leakProof || q.dishwasher || q.light || q.gift || q.kids || q.category || q.colors.length || q.cheapest
  );
}

function strongSignals(q: Query) {
  return !!(q.maxCents || q.minCents || q.useCases.length || q.gift || q.kids || q.targetCapacity);
}

/** Finds products named in the message, longest names first ("Little Ridge" before "Ridge"). */
export function findMentions(text: string, catalog: CatalogProduct[]): CatalogProduct[] {
  let t = ` ${norm(text).replace(/[^a-z0-9 ]/g, " ")} `;
  const names = catalog
    .flatMap((p) => [{ p, n: norm(p.name) }, { p, n: norm(p.shortName) }])
    .sort((a, b) => b.n.length - a.n.length);
  const found: CatalogProduct[] = [];
  for (const { p, n } of names) {
    const key = ` ${n.replace(/[^a-z0-9 ]/g, " ")} `;
    const idx = t.indexOf(key);
    if (idx >= 0) {
      if (!found.includes(p)) found.push(p);
      t = t.slice(0, idx) + " ".repeat(key.length - 1) + t.slice(idx + key.length - 1);
    }
  }
  // Keep the order in which they appear in the message.
  const original = norm(text);
  return found.sort((a, b) => indexOfName(original, a) - indexOfName(original, b));
}

function indexOfName(t: string, p: CatalogProduct) {
  const i = t.indexOf(norm(p.shortName));
  return i >= 0 ? i : t.indexOf(norm(p.name));
}

// ---------------------------------------------------------------- scoring

function capLabel(ml: number | null) {
  if (!ml) return "";
  return ml >= 1000 ? `${ml / 1000}L` : `${ml}ml`;
}

function variantLabel(v: CatalogVariant) {
  return [v.size !== "One size" ? v.size : null, v.color].filter(Boolean).join(" · ");
}

function colorMatches(color: string, families: string[]) {
  const c = color.toLowerCase();
  return families.some((f) => (COLOR_FAMILIES[f] ?? [f]).some((w) => c.includes(w)));
}

function parseAgeRange(r: string | null): [number, number] | null {
  if (!r) return null;
  const m = r.match(/(\d+)\D+(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

function variantFits(v: CatalogVariant, q: Query) {
  if (v.stock <= 0) return false;
  if (q.maxCents !== undefined && v.priceCents > q.maxCents) return false;
  if (q.minCents !== undefined && v.priceCents < q.minCents) return false;
  const cap = v.capacityMl;
  if (q.targetCapacity && (!cap || cap < q.targetCapacity * 0.8 || cap > q.targetCapacity * 1.25)) return false;
  if (q.minCapacity && (!cap || cap < q.minCapacity)) return false;
  if (q.maxCapacity && (!cap || cap > q.maxCapacity)) return false;
  return true;
}

function productFits(p: CatalogProduct, q: Query) {
  if (q.excludeIds.includes(p.id)) return false;
  if (q.kids) {
    if (p.category !== "kids") return false;
    const range = parseAgeRange(p.ageRange);
    if (q.age !== undefined && range && (q.age < range[0] || q.age > range[1])) return false;
  } else {
    if (p.category === "kids") return false;
    if (q.category && p.category !== q.category) return false;
    if (!q.category && !q.gift && p.category === "accessories") return false;
  }
  if (q.leakProof && !p.leakProof) return false;
  if (q.dishwasher && !p.dishwasherSafe) return false;
  if (q.coldAllDay && p.coldHours < 24) return false;
  if (q.hot && p.hotHours < 6) return false;
  return true;
}

function pickVariant(p: CatalogProduct, q: Query): CatalogVariant | null {
  const fits = p.variants.filter((v) => variantFits(v, q));
  if (!fits.length) return null;
  const target = q.targetCapacity ?? (q.minCapacity ? q.minCapacity : q.maxCapacity ? 0 : 750);
  return [...fits].sort((a, b) => {
    if (q.cheapest && a.priceCents !== b.priceCents) return a.priceCents - b.priceCents;
    const ca = q.colors.length && colorMatches(a.color, q.colors) ? 0 : 1;
    const cb = q.colors.length && colorMatches(b.color, q.colors) ? 0 : 1;
    if (ca !== cb) return ca - cb;
    const da = Math.abs((a.capacityMl ?? target) - target);
    const db = Math.abs((b.capacityMl ?? target) - target);
    if (da !== db) return da - db;
    if (a.priceCents !== b.priceCents) return a.priceCents - b.priceCents;
    return b.stock - a.stock;
  })[0];
}

function score(p: CatalogProduct, v: CatalogVariant, q: Query, boostIds: number[]) {
  let s = p.rating;
  s += q.useCases.filter((u) => p.useCases.includes(u)).length * 3;
  if (q.cold) s += p.coldHours / 12;
  if (q.coldAllDay) s += (p.coldHours - 24) / 12;
  if (q.hot) s += p.hotHours / 6;
  if (q.light) s += (400 - p.weightG) / 80;
  if (q.gift) s += p.rating + (p.useCases.includes("gift") ? 2 : 0) + Math.log10(1 + p.reviewCount) / 2 - (p.category === "accessories" ? 2 : 0);
  if (q.colors.length) s += colorMatches(v.color, q.colors) ? 2 : -1.5;
  if (q.leakProof && p.leakProof) s += 0.5;
  if (boostIds.includes(p.id)) s += 2;
  const text = `${p.name} ${p.tagline}`.toLowerCase();
  s += (q.features ?? []).filter((f) => text.includes(f)).length * 3;
  const name = p.name.toLowerCase();
  s += (q.words ?? []).filter((w) => name.includes(w)).length;
  return s;
}

interface Pick {
  p: CatalogProduct;
  v: CatalogVariant;
  s: number;
}

export function rankProducts(catalog: CatalogProduct[], q: Query, boostIds: number[] = []): Pick[] {
  let picks: Pick[] = [];
  for (const p of catalog) {
    if (!productFits(p, q)) continue;
    const v = pickVariant(p, q);
    if (!v) continue;
    picks.push({ p, v, s: score(p, v, q, boostIds) });
  }
  // When the shopper names a use, prefer products made for it.
  const useCases = q.useCases.filter((u) => u !== "kids");
  if (useCases.length) {
    const matching = picks.filter((x) => useCases.some((u) => x.p.useCases.includes(u)));
    if (matching.length) picks = matching;
  }
  if (q.cheapest) return picks.sort((a, b) => a.v.priceCents - b.v.priceCents || b.s - a.s);
  return picks.sort((a, b) => b.s - a.s || a.v.priceCents - b.v.priceCents);
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function reasonFor(p: CatalogProduct, v: CatalogVariant, q: Query) {
  const bits: string[] = [];
  if ((q.coldAllDay || q.cold) && p.coldHours) bits.push(`keeps drinks cold for ${p.coldHours} hours`);
  if (q.hot && p.hotHours) bits.push(`keeps drinks hot for ${p.hotHours} hours`);
  if ((q.leakProof || q.kids) && p.leakProof) bits.push("leak-proof lid");
  if (q.dishwasher && p.dishwasherSafe) bits.push("dishwasher safe");
  if (q.light) bits.push(`weighs just ${p.weightG}g`);
  if (q.kids && p.ageRange) bits.push(`made for ages ${p.ageRange.replace("years", "").trim()}`);
  const uc = q.useCases.find((u) => u !== "kids" && p.useCases.includes(u));
  if (uc && bits.length < 2) bits.push(`made for ${USE_CASE_PHRASE[uc]}`);
  if (q.colors.length && colorMatches(v.color, q.colors)) bits.push(`comes in ${v.color}`);
  if (q.cheapest && bits.length < 2) bits.push(`one of our most affordable ${p.category === "accessories" ? "accessories" : "picks"}`);
  if (q.gift && bits.length < 2) bits.push(`rated ${p.rating.toFixed(1)}★ by ${p.reviewCount} customers`);
  if (!bits.length) bits.push(p.tagline.replace(/\.$/, "").toLowerCase());
  const size = v.capacityMl ? `${capLabel(v.capacityMl)} for ${shortMoney(v.priceCents)}` : shortMoney(v.priceCents);
  return `${cap(bits.slice(0, 3).join(", "))} — ${size}.`;
}

function toCard(p: CatalogProduct, v: CatalogVariant, q: Query): ProductCard {
  return {
    productId: p.id,
    variantId: v.id,
    slug: p.slug,
    name: p.name,
    variantLabel: variantLabel(v),
    image: v.image,
    priceCents: v.priceCents,
    rating: p.rating,
    reason: reasonFor(p, v, q),
  };
}

function describeQuery(q: Query) {
  const parts: string[] = [];
  if (q.kids) parts.push(q.age !== undefined ? `a ${q.age} year old` : "kids");
  const uc = q.useCases.filter((u) => u !== "kids").map((u) => USE_CASE_PHRASE[u]);
  if (uc.length) parts.push(uc.join(" and "));
  if (q.gift && !parts.length) parts.push("a gift");
  let s = parts.length ? ` for ${parts.join(", ")}` : "";
  if (q.maxCents && q.minCents) s += ` between ${shortMoney(q.minCents)} and ${shortMoney(q.maxCents)}`;
  else if (q.maxCents) s += ` under ${shortMoney(q.maxCents)}`;
  return s;
}

const DEFAULT_CHIPS = ["Something for hiking under $35", "A leak-proof bottle for my 6 year old", "Gift ideas under $25", "Shipping & returns"];

function recommend(catalog: CatalogProduct[], q: Query, ctx: ShopperContext, intent: Intent, lead?: string, boostIds: number[] = []): ShopperReply {
  const picks = rankProducts(catalog, q, boostIds).slice(0, 3);
  if (!picks.length) return noMatch(catalog, q, ctx);
  const cards = picks.map(({ p, v }) => toCard(p, v, q));
  const top = picks[0];
  const intro = lead ?? `Here ${picks.length === 1 ? "is my top pick" : `are my top ${picks.length} picks`}${describeQuery(q)}.`;
  const why = reasonFor(top.p, top.v, q).replace(/ — .*$/, "");
  const reply = `${intro} My favourite is the ${top.p.name}: ${why.charAt(0).toLowerCase()}${why.slice(1)}.`;
  const chips: string[] = [];
  if (picks.length > 1) chips.push("Compare these");
  chips.push("Show cheaper options");
  if (!q.kids && q.category !== "accessories") chips.push("Something bigger");
  chips.push(q.gift ? "Shipping & returns" : "Gift ideas under $25");
  return {
    reply,
    cards,
    chips: chips.slice(0, 4),
    intent,
    answered: true,
    context: { ...ctx, lastProductIds: cards.map((c) => c.productId), lastQuery: q, pendingOrderNumber: undefined },
  };
}

function noMatch(catalog: CatalogProduct[], q: Query, ctx: ShopperContext): ShopperReply {
  const chips: string[] = [];
  let hint = "";
  if (q.maxCents) {
    const relaxed = rankProducts(catalog, { ...q, maxCents: undefined, minCents: undefined });
    if (relaxed.length) {
      const cheapest = Math.min(...relaxed.map((r) => r.v.priceCents));
      const nextBudget = Math.ceil(cheapest / 500) * 5;
      hint = ` The closest match starts at ${shortMoney(cheapest)}.`;
      chips.push(`Show options under $${nextBudget}`);
    }
  }
  chips.push(...DEFAULT_CHIPS.slice(0, 3 - chips.length));
  return {
    reply: `I couldn't find anything in stock that matches all of that${describeQuery(q)}.${hint} You could loosen one of the requirements and I'll look again.`,
    cards: [],
    chips,
    intent: "no_match",
    answered: false,
    context: { ...ctx, lastQuery: q, lastProductIds: [], pendingOrderNumber: undefined },
  };
}

// ---------------------------------------------------------------- compare

function compareReply(products: CatalogProduct[], ctx: ShopperContext): ShopperReply {
  const list = products.slice(0, 3);
  const rows = compareProducts(list);
  const names = list.map((p) => p.shortName);
  const wins: string[][] = list.map(() => []);
  const say: Record<string, string> = {
    price: "costs less",
    value: "is better value per litre",
    cold: "keeps drinks cold longer",
    hot: "keeps drinks hot longer",
    weight: "is lighter",
    capacity: "comes bigger",
    leak: "is leak-proof",
    dishwasher: "is dishwasher safe",
    rating: "is rated higher",
  };
  for (const r of rows) if (r.best !== null && say[r.key]) wins[r.best].push(`${say[r.key]} (${r.values[r.best]})`);
  const parts = list
    .map((p, i) => (wins[i].length ? `the ${p.shortName} ${wins[i].slice(0, 3).join(", ")}` : null))
    .filter(Boolean) as string[];
  const summary = parts.length ? `${cap(parts.join("; "))}.` : "They're very evenly matched.";
  const cards: ProductCard[] = [];
  const oos: string[] = [];
  const q: Query = { useCases: [], colors: [], excludeIds: [] };
  for (const p of list) {
    const v = pickVariant(p, q);
    if (v) cards.push(toCard(p, v, q));
    else oos.push(p.name);
  }
  const oosNote = oos.length ? ` Note: the ${oos.join(" and ")} ${oos.length > 1 ? "are" : "is"} out of stock right now.` : "";
  return {
    reply: `Here's how the ${names.join(names.length > 2 ? ", " : " and ")} compare: ${summary}${oosNote}`,
    cards,
    chips: ["Which is best for hiking?", "Show cheaper options", `Open full comparison`],
    compare: { products: list.map((p) => ({ name: p.name, slug: p.slug })), rows },
    intent: "compare",
    answered: true,
    context: { ...ctx, lastProductIds: list.map((p) => p.id), pendingOrderNumber: undefined },
  };
}

// ---------------------------------------------------------------- product questions

function productReply(p: CatalogProduct, text: string, catalog: CatalogProduct[], ctx: ShopperContext): ShopperReply {
  const t = norm(text);
  const q = parseQuery(t);
  const inStock = p.variants.filter((v) => v.stock > 0);
  const facts: string[] = [];
  if (/dishwasher|wash|clean/.test(t)) facts.push(p.dishwasherSafe ? `Yes, the ${p.shortName} is dishwasher safe.` : `The ${p.shortName} is hand wash only — warm soapy water and a bottle brush work best.`);
  if (/leak|spill/.test(t)) facts.push(p.leakProof ? `Yes, it has a fully leak-proof lid.` : `It's splash resistant but not leak-proof, so keep it upright in a bag.`);
  if (/cold|ice/.test(t)) facts.push(p.coldHours ? `It keeps drinks cold for up to ${p.coldHours} hours.` : `It isn't insulated, so it won't keep drinks cold.`);
  if (/hot|warm|coffee|tea/.test(t)) facts.push(p.hotHours ? `It keeps drinks hot for up to ${p.hotHours} hours.` : `It isn't made for hot drinks.`);
  if (/weigh|heavy|light/.test(t)) facts.push(`It weighs ${p.weightG}g empty.`);
  if (/size|capacity|big|how much|ml|litre|liter/.test(t)) {
    const sizes = [...new Set(p.variants.map((v) => v.size))];
    facts.push(`It comes in ${sizes.join(", ")}.`);
  }
  if (/colou?r/.test(t) || q.colors.length) {
    const cols = [...new Set(inStock.map((v) => v.color))];
    facts.push(cols.length ? `In stock colours: ${cols.join(", ")}.` : "");
  }
  if (/age|old|kid|child/.test(t) && p.ageRange) facts.push(`It's designed for ages ${p.ageRange}.`);
  if (/price|cost|how much|\$/.test(t)) {
    const prices = p.variants.map((v) => v.priceCents);
    const lo = Math.min(...prices);
    const hi = Math.max(...prices);
    facts.push(lo === hi ? `It's ${shortMoney(lo)}.` : `It's ${shortMoney(lo)} to ${shortMoney(hi)} depending on size.`);
  }
  if (/stock|available|availability/.test(t) || !inStock.length) {
    facts.push(inStock.length ? `It's in stock (${inStock.length} option${inStock.length > 1 ? "s" : ""} available).` : `It's out of stock right now.`);
  }

  if (!inStock.length) {
    // Never offer an out-of-stock product; suggest the closest in-stock alternative.
    const alt = rankProducts(catalog, { useCases: p.useCases.filter((u) => u !== "gift").slice(0, 2), colors: [], excludeIds: [p.id], kids: p.category === "kids" || undefined, category: p.category as Query["category"], leakProof: p.leakProof || undefined }).slice(0, 2);
    const altQ: Query = { useCases: [], colors: [], excludeIds: [] };
    return {
      reply: `Sorry, the ${p.name} is out of stock right now.${alt.length ? ` A similar option you can order today is the ${alt[0].p.name}.` : ""}`,
      cards: alt.map(({ p: ap, v }) => toCard(ap, v, altQ)),
      chips: ["Show cheaper options", ...DEFAULT_CHIPS.slice(0, 2)],
      intent: "product",
      answered: true,
      context: { ...ctx, lastProductIds: alt.map((a) => a.p.id), lastQuery: { useCases: p.useCases.slice(0, 2), colors: [], excludeIds: [], category: p.category as Query["category"], kids: p.category === "kids" || undefined }, pendingOrderNumber: undefined },
    };
  }
  const v = pickVariant(p, { ...q, maxCents: undefined, minCents: undefined }) ?? inStock[0];
  const summary = facts.filter(Boolean).length
    ? facts.filter(Boolean).join(" ")
    : `${p.tagline} It keeps drinks cold for ${p.coldHours} hours${p.hotHours ? ` and hot for ${p.hotHours}` : ""}, weighs ${p.weightG}g and is ${p.leakProof ? "leak-proof" : "splash resistant"}.`;
  return {
    reply: `${summary}`,
    cards: [toCard(p, v, { useCases: [], colors: q.colors, excludeIds: [] })],
    chips: [`Compare the ${p.shortName} with similar`, "Show cheaper options", "Something bigger"],
    intent: "product",
    answered: true,
    context: { ...ctx, lastProductIds: [p.id], lastQuery: { useCases: p.useCases.filter((u) => u !== "gift").slice(0, 2), colors: [], excludeIds: [], category: p.category as Query["category"], kids: p.category === "kids" || undefined }, pendingOrderNumber: undefined },
  };
}

// ---------------------------------------------------------------- orders & policies

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;

function findOrderNumber(t: string) {
  const m = t.match(/\btb[\s-]?#?(\d{3,7})\b/i) ?? t.match(/\border\s*(?:number|no\.?|num|#)?\s*(?:is\s*)?#?\s*(\d{4,7})\b/i) ?? t.match(/#\s?(\d{4,7})\b/);
  return m ? `TB-${m[1]}` : null;
}

function statusLine(o: OrderSummary) {
  const d = (x: Date) => x.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  switch (o.status) {
    case "Paid":
    case "Pending":
      return `we've received it (placed ${d(o.createdAt)}) and it's being prepared for packing.`;
    case "Packed":
      return `it's packed and will be handed to the courier within one business day.`;
    case "Shipped":
      return `it shipped on ${d(o.updatedAt)} and usually arrives 3–5 business days after shipping.`;
    case "Delivered":
      return `it was delivered on ${d(o.updatedAt)}. Enjoy!`;
    case "Cancelled":
      return `it was cancelled. If you didn't expect this, please contact help@trailhead.example.`;
    default:
      return `its status is ${o.status}.`;
  }
}

async function orderReply(text: string, ctx: ShopperContext, deps: EngineDeps): Promise<ShopperReply> {
  const number = findOrderNumber(text) ?? ctx.pendingOrderNumber ?? null;
  const email = text.match(EMAIL_RE)?.[0]?.toLowerCase() ?? ctx.email ?? null;
  const base = { cards: [], intent: "order" as const, answered: true };
  if (!number) {
    return { ...base, reply: "I can check that for you. What's your order number (it looks like TB-1042) and the email you used at checkout?", chips: [], context: { ...ctx, email: email ?? undefined } };
  }
  if (!email) {
    return { ...base, reply: `Thanks! To keep your details private, what email address did you use for order ${number}?`, chips: [], context: { ...ctx, pendingOrderNumber: number } };
  }
  const order = deps.lookupOrder ? await deps.lookupOrder(number, email) : null;
  if (!order) {
    return {
      ...base,
      reply: `I couldn't find order ${number} with that email address. Please check both and try again, or email help@trailhead.example.`,
      chips: ["Shipping & returns"],
      context: { ...ctx, pendingOrderNumber: undefined, email },
    };
  }
  return {
    ...base,
    reply: `Order ${order.number} is ${order.status.toLowerCase()}: ${statusLine(order)}`,
    order,
    chips: ["What's your returns policy?", "Gift ideas under $25"],
    context: { ...ctx, pendingOrderNumber: undefined, email },
  };
}

function policyMatch(t: string) {
  let best: (typeof POLICIES)[number] | null = null;
  let bestScore = 0;
  for (const p of POLICIES) {
    const s = p.keywords.filter((k) => new RegExp(`\\b${k}`).test(t)).length;
    if (s > bestScore) {
      best = p;
      bestScore = s;
    }
  }
  return best;
}

// ---------------------------------------------------------------- main

const ORDER_RE = /\b(where('?s| is) my (order|package|parcel)|track(ing)?( my)? (order|package)|order status|status of my order|my order|has my order|when will my order|did my order)\b/;

export async function respond(message: string, rawContext: unknown, catalog: CatalogProduct[], deps: EngineDeps = {}): Promise<ShopperReply> {
  const ctx = contextSchema.safeParse(rawContext ?? {}).data ?? contextSchema.parse({});
  const t = norm(message).slice(0, 500);
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const lastProducts = ctx.lastProductIds.map((id) => byId.get(id)).filter((p): p is CatalogProduct => !!p);

  if (!t) return { reply: "Ask me anything about our bottles, tumblers and gear.", cards: [], chips: DEFAULT_CHIPS, intent: "greeting", answered: true, context: ctx };

  if (/^(hi|hello|hey|hiya|yo|howdy|good (morning|afternoon|evening))\b[\s!.,]*$|^(what can you do|help|how does this work)\??$/.test(t)) {
    return {
      reply: "Hi! I'm the Trailhead AI shopper. Tell me what you need in your own words — what it's for, your budget, how long it should keep drinks cold or hot — and I'll pick the best match from what's in stock. I can also compare products and check an order.",
      cards: [],
      chips: DEFAULT_CHIPS,
      intent: "greeting",
      answered: true,
      context: ctx,
    };
  }
  if (/^(thanks|thank you|thx|cheers|great,? thanks|perfect,? thanks|ok thanks)\b/.test(t)) {
    return { reply: "You're welcome! Anything else I can help you find?", cards: [], chips: DEFAULT_CHIPS.slice(0, 3), intent: "thanks", answered: true, context: ctx };
  }

  // Order status (needs the order number and the email used on the order).
  if (findOrderNumber(t) || ORDER_RE.test(t) || (ctx.pendingOrderNumber && EMAIL_RE.test(t))) {
    return orderReply(message, ctx, deps);
  }

  const q = parseQuery(t);
  const mentions = findMentions(t, catalog);
  const wantsCompare = /\b(compare|comparison|vs\.?|versus|difference|differences|better|which (one|is)|or the)\b/.test(t);

  if (mentions.length >= 2 && (wantsCompare || mentions.length <= 3)) return compareReply(mentions, ctx);
  if (wantsCompare && /\b(these|them|those|both|all three|the two|the first two)\b/.test(t) && lastProducts.length >= 2) {
    return compareReply(lastProducts, ctx);
  }
  const similarTo = mentions.length === 1 && /\bcompare\b.*\bsimilar\b/.test(t) ? mentions[0] : wantsCompare && /\b(these|them|those|it|this)\b/.test(t) && lastProducts.length === 1 ? lastProducts[0] : null;
  if (similarTo) {
    const p = similarTo;
    const similar = rankProducts(catalog, { useCases: p.useCases.filter((u) => u !== "gift").slice(0, 2), colors: [], excludeIds: [p.id], category: p.category as Query["category"], kids: p.category === "kids" || undefined }).slice(0, 2);
    return compareReply([p, ...similar.map((s) => s.p)], ctx);
  }

  const recommendWords = /\b(need|needs|looking for|recommend|suggest|something|anything|any|best|want|show me|find|options?|ideas?)\b/.test(t);
  if (mentions.length === 1 && !(recommendWords && strongSignals(q)) && !/\b(cheaper|bigger|larger|smaller|like the|similar to|instead of)\b/.test(t)) {
    return productReply(mentions[0], t, catalog, ctx);
  }

  const policy = policyMatch(t);
  const strongPolicy = policy && policy.id !== "care";
  if (policy && ((strongPolicy && !q.useCases.length && !q.kids) || !hasSignals(q))) {
    return {
      reply: policy.text,
      cards: [],
      chips: POLICIES.filter((p) => p.id !== policy.id && p.id !== "contact" && p.id !== "personalisation").slice(0, 3).map((p) => (p.id === "shipping" ? "How long is shipping?" : p.id === "returns" ? "What's your returns policy?" : p.id === "warranty" ? "Is there a warranty?" : "How do I clean my bottle?")),
      intent: "policy",
      answered: true,
      context: ctx,
    };
  }

  // "Which is best for hiking?" right after a comparison: choose among those.
  if (/\bwhich\b/.test(t) && lastProducts.length >= 2 && mentions.length === 0 && hasSignals(q)) {
    const among = rankProducts(lastProducts, q);
    if (among.length) return recommend(lastProducts, q, ctx, "followup", `Of those, I'd pick the ${among[0].p.name}.`);
  }

  // Follow-ups that build on the previous answer.
  const prev = ctx.lastQuery ?? (lastProducts.length ? { useCases: [], colors: [], excludeIds: [] } : undefined);
  const anchor = mentions.length === 1 ? [mentions[0]] : lastProducts;
  if (prev || anchor.length) {
    const base: Query = { ...(prev ?? { useCases: [], colors: [], excludeIds: [] }), excludeIds: [] };
    const shownPrices = anchor.map((p) => Math.min(...p.variants.filter((v) => v.stock > 0).map((v) => v.priceCents).concat(Infinity)));
    if (/\b(cheaper|less expensive|lower price|more affordable|too expensive|too pricey|budget option|cheapest)\b/.test(t) && anchor.length) {
      const ceiling = Math.min(...shownPrices) - 1;
      const next = { ...base, ...mergeNew(q), maxCents: Math.min(ceiling, q.maxCents ?? Infinity) };
      if (!Number.isFinite(next.maxCents) || rankProducts(catalog, next).length === 0) {
        return { ...recommend(catalog, base, ctx, "followup", "That's already the most affordable match I have for this."), intent: "followup" };
      }
      const ranked = rankProducts(catalog, next);
      const uses = next.useCases.filter((u) => u !== "kids");
      const lostUse = uses.length && !uses.some((u) => ranked[0].p.useCases.includes(u));
      const lead = lostUse
        ? `Nothing cheaper is made specifically for ${uses.map((u) => USE_CASE_PHRASE[u]).join(" and ")}, but here ${ranked.length > 1 ? "are good options" : "is a good option"} under ${shortMoney(Math.min(...shownPrices))}.`
        : `Here are cheaper options, all under ${shortMoney(Math.min(...shownPrices))}.`;
      return recommend(catalog, next, ctx, "followup", lead);
    }
    if (/\b(bigger|larger|more capacity|holds more|more water|biggest|largest)\b/.test(t) && anchor.length) {
      const maxShown = Math.max(...anchor.flatMap((p) => p.variants.map((v) => v.capacityMl ?? 0)));
      const next: Query = { ...base, ...mergeNew(q), targetCapacity: undefined, maxCapacity: undefined, minCapacity: Math.max(maxShown + 1, 600) };
      if (rankProducts(catalog, next).length === 0) {
        const at: Query = { ...base, targetCapacity: undefined, maxCapacity: undefined, minCapacity: maxShown };
        return recommend(catalog, at, ctx, "followup", `${capLabel(maxShown)} is the biggest size I have for this${base.maxCents ? " within your budget" : ""}.`);
      }
      return recommend(catalog, next, ctx, "followup", "Here are bigger options:");
    }
    if (/\b(smaller|more compact|less capacity|smallest)\b/.test(t) && anchor.length) {
      const minShown = Math.min(...anchor.flatMap((p) => p.variants.map((v) => v.capacityMl ?? 99999)));
      return recommend(catalog, { ...base, ...mergeNew(q), targetCapacity: undefined, minCapacity: undefined, maxCapacity: Math.max(minShown - 1, 350) }, ctx, "followup", "Here are smaller options:");
    }
    if (/\b(other options|something else|more options|show more|anything else|others|alternatives?|different ones?)\b/.test(t) && prev) {
      return recommend(catalog, { ...base, excludeIds: ctx.lastProductIds }, ctx, "followup", "Here are a few other options:");
    }
    if (/\blighter\b/.test(t) && anchor.length) {
      const minW = Math.min(...anchor.map((p) => p.weightG));
      const lighter = catalog.filter((p) => p.weightG < minW).map((p) => p.id);
      const next = { ...base, light: true, excludeIds: catalog.filter((p) => !lighter.includes(p.id)).map((p) => p.id).slice(0, 30) };
      return recommend(catalog, next, ctx, "followup", "Here are lighter options:");
    }
    // Short refinements such as "in pink?", "what about dishwasher safe" or "under $30".
    const words = t.split(" ").length;
    if (prev && hasSignals(q) && words <= 8 && !q.category && (/^(and|also|what about|how about|only|must|in|any|does it come|with|but|make it|under|below|preferably)\b/.test(t) || !strongSignals(q) || (q.maxCents && !q.useCases.length && !q.gift && !q.kids && !q.category))) {
      return recommend(catalog, { ...base, ...mergeNew(q) }, ctx, "followup");
    }
  }

  if (hasSignals(q) || recommendWords) {
    if (!hasSignals(q)) {
      return recommend(catalog, { ...q, gift: true }, ctx, "recommend", "Here are our most-loved products right now. Tell me what it's for and your budget and I'll narrow it down.");
    }
    return recommend(catalog, q, ctx, "recommend", undefined, mentions.map((m) => m.id));
  }

  return {
    reply: "Sorry, I couldn't find that in our store. I can help you choose a bottle, tumbler or accessory, compare products, or check an order. Try telling me what it's for and your budget.",
    cards: [],
    chips: DEFAULT_CHIPS,
    intent: "unknown",
    answered: false,
    context: ctx,
  };
}

/** Only the parts of a new message that the shopper actually said. */
function mergeNew(q: Query): Partial<Query> {
  const out: Partial<Query> = {};
  for (const [k, v] of Object.entries(q) as [keyof Query, unknown][]) {
    if (v === undefined) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    (out as Record<string, unknown>)[k] = v;
  }
  if (out.kids) out.category = "kids";
  return out;
}
