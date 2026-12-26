// Categories, product kinds and specification definitions for the store.
// Shared by the shop pages, filters, compare table, admin form and the AI
// shopper, so every part of the store describes products the same way.
// Safe to import in the browser (no database code here).

export const STORE = {
  name: "Fernway Market",
  short: "Fernway",
  tagline: "Everyday goods, chosen well",
  email: "help@fernway.example",
  orderPrefix: "FW",
} as const;

export const CATEGORY_KEYS = ["clothing", "electronics", "home", "beauty", "sports", "kids"] as const;
export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  clothing: "Clothing & shoes",
  electronics: "Electronics & gadgets",
  home: "Home & kitchen",
  beauty: "Beauty & personal care",
  sports: "Sports & outdoors",
  kids: "Kids & toys",
};

export const CATEGORY_SHORT: Record<CategoryKey, string> = {
  clothing: "Clothing",
  electronics: "Electronics",
  home: "Home & kitchen",
  beauty: "Beauty",
  sports: "Sports & outdoors",
  kids: "Kids & toys",
};

export function isCategory(c: string | null | undefined): c is CategoryKey {
  return !!c && (CATEGORY_KEYS as readonly string[]).includes(c);
}

// ---------------------------------------------------------------- specifications

export type SpecValue = string | number | boolean;
export type Specs = Record<string, SpecValue>;

export interface SpecDef {
  label: string;
  type: "number" | "bool" | "text";
  unit?: string;
  /** For numbers: which direction is better when comparing. */
  better?: "higher" | "lower";
  /** How the AI shopper says a product wins this row ("lasts longer on a charge"). */
  win?: string;
  /** Words that mean a shopper is asking about this spec. */
  ask?: RegExp;
}

export const SPECS: Record<string, SpecDef> = {
  material: { label: "Material", type: "text", ask: /\b(material|made of|fabric|cotton|wool|leather|steel|wood)\b/ },
  fit: { label: "Fit", type: "text", ask: /\b(fit|fits|cut|true to size)\b/ },
  care: { label: "Care", type: "text", ask: /\b(wash|washing|care|clean|machine wash)\b/ },
  waterproof: { label: "Waterproof", type: "bool", win: "is waterproof", ask: /\b(waterproof|water ?proof|rain|wet)\b/ },
  waterResistance: { label: "Water resistance", type: "text", ask: /\b(water|swim|shower|sweat|ipx?\d)\b/ },
  weightG: { label: "Weight", type: "number", unit: "g", better: "lower", win: "is lighter", ask: /\b(weigh|weight|heavy|light)\b/ },
  batteryHours: { label: "Battery life", type: "number", unit: "h", better: "higher", win: "lasts longer on a charge", ask: /\b(battery|charge|charging|last)\b/ },
  noiseCancelling: { label: "Noise cancelling", type: "bool", win: "has noise cancelling", ask: /\b(noise|anc|cancel)/ },
  wireless: { label: "Wireless", type: "bool", win: "is wireless", ask: /\b(wireless|bluetooth|cable|wired)\b/ },
  connectivity: { label: "Connectivity", type: "text", ask: /\b(bluetooth|usb|connect|wi-?fi|port)\b/ },
  screenIn: { label: "Screen size", type: "number", unit: "in", better: "higher", win: "has a bigger screen", ask: /\b(screen|display|inch)\b/ },
  resolution: { label: "Resolution", type: "text", ask: /\b(resolution|4k|1080|hd)\b/ },
  ramGb: { label: "Memory (RAM)", type: "number", unit: "GB", better: "higher", win: "has more memory", ask: /\b(ram|memory)\b/ },
  processor: { label: "Processor", type: "text", ask: /\b(processor|cpu|chip|fast)\b/ },
  fitsLaptopIn: { label: "Fits laptops up to", type: "number", unit: "in", better: "higher", win: "fits a bigger laptop", ask: /\b(laptop|inch|fit)\b/ },
  capacityL: { label: "Capacity", type: "number", unit: "L", better: "higher", win: "holds more", ask: /\b(capacity|litre|liter|how much|hold)\b/ },
  coldHours: { label: "Keeps cold", type: "number", unit: "h", better: "higher", win: "keeps drinks cold longer", ask: /\b(cold|ice|icy|chilled)\b/ },
  hotHours: { label: "Keeps hot", type: "number", unit: "h", better: "higher", win: "keeps drinks hot longer", ask: /\b(hot|warm|coffee|tea)\b/ },
  leakProof: { label: "Leak-proof", type: "bool", win: "is leak-proof", ask: /\b(leak|spill)/ },
  dishwasherSafe: { label: "Dishwasher safe", type: "bool", win: "is dishwasher safe", ask: /\b(dishwasher)\b/ },
  nonStick: { label: "Non-stick", type: "bool", win: "is non-stick", ask: /\b(non-?stick|stick)\b/ },
  inductionReady: { label: "Works on induction", type: "bool", win: "works on induction", ask: /\b(induction|hob|stove)\b/ },
  wattage: { label: "Power", type: "number", unit: "W", better: "higher", win: "is more powerful", ask: /\b(watt|power|powerful)\b/ },
  burnHours: { label: "Burn time", type: "number", unit: "h", better: "higher", win: "burns longer", ask: /\b(burn|last)\b/ },
  skinType: { label: "Best for", type: "text", ask: /\b(skin|sensitive|oily|dry)\b/ },
  volumeMl: { label: "Size", type: "number", unit: "ml", better: "higher", ask: /\b(ml|size|how much)\b/ },
  keyIngredients: { label: "Key ingredients", type: "text", ask: /\b(ingredient|contain|notes|scent|smell)\b/ },
  spf: { label: "Sun protection", type: "number", unit: "SPF", better: "higher", win: "has higher sun protection", ask: /\b(spf|sun)\b/ },
  fragranceFree: { label: "Fragrance-free", type: "bool", win: "is fragrance-free", ask: /\b(fragrance|scent|perfume|unscented)\b/ },
  vegan: { label: "Vegan", type: "bool", win: "is vegan", ask: /\b(vegan|animal)\b/ },
  crueltyFree: { label: "Cruelty-free", type: "bool", win: "is cruelty-free", ask: /\b(cruelty|tested on animals)\b/ },
  pieces: { label: "Pieces", type: "number", better: "higher", win: "has more pieces", ask: /\b(pieces?|how many|count)\b/ },
  thicknessMm: { label: "Thickness", type: "number", unit: "mm", better: "higher", win: "is thicker", ask: /\b(thick|cushion)\b/ },
  sleeps: { label: "Sleeps", type: "number", better: "higher", win: "sleeps more people", ask: /\b(sleeps?|people|person)\b/ },
  tempRating: { label: "Temperature rating", type: "text", ask: /\b(temperature|warm|cold|degrees?)\b/ },
  players: { label: "Players", type: "text", ask: /\b(players?|people)\b/ },
  power: { label: "Power source", type: "text", ask: /\b(batter(y|ies)|rechargeable|power|plug)\b/ },
  skills: { label: "Builds skills", type: "text", ask: /\b(skills?|learn|educational|stem)\b/ },
  warranty: { label: "Warranty", type: "text", ask: /\b(warranty|guarantee)\b/ },
};

/** The specs each category shows, in order, on product pages and in comparisons. */
export const CATEGORY_SPECS: Record<CategoryKey, string[]> = {
  clothing: ["material", "fit", "waterproof", "weightG", "care"],
  electronics: ["noiseCancelling", "batteryHours", "wireless", "connectivity", "screenIn", "resolution", "processor", "ramGb", "fitsLaptopIn", "waterproof", "waterResistance", "weightG", "warranty"],
  home: ["capacityL", "material", "nonStick", "dishwasherSafe", "inductionReady", "wattage", "pieces", "burnHours", "power", "warranty"],
  beauty: ["skinType", "volumeMl", "spf", "keyIngredients", "fragranceFree", "vegan", "crueltyFree", "batteryHours", "waterproof", "waterResistance", "wattage", "pieces"],
  sports: ["capacityL", "coldHours", "hotHours", "leakProof", "dishwasherSafe", "waterproof", "material", "thicknessMm", "sleeps", "tempRating", "pieces", "weightG"],
  kids: ["pieces", "material", "power", "batteryHours", "skills", "players", "leakProof", "dishwasherSafe", "coldHours", "waterproof"],
};

/** Attribute filters shown on a category page (no brands, only real features). */
export const CATEGORY_FILTERS: Record<CategoryKey, { key: string; label: string; options?: [string, string][] }[]> = {
  clothing: [{ key: "waterproof", label: "Waterproof" }, { key: "material", label: "Material" }],
  electronics: [
    { key: "noiseCancelling", label: "Noise cancelling" },
    { key: "wireless", label: "Wireless" },
    { key: "waterproof", label: "Waterproof" },
    { key: "batteryHours", label: "Battery life", options: [["10", "10 hours+"], ["24", "24 hours+"], ["40", "40 hours+"]] },
  ],
  home: [
    { key: "dishwasherSafe", label: "Dishwasher safe" },
    { key: "nonStick", label: "Non-stick" },
    { key: "inductionReady", label: "Works on induction" },
    { key: "capacityL", label: "Capacity", options: [["1.5", "1.5 L+"], ["5", "5 L+"]] },
  ],
  beauty: [
    { key: "vegan", label: "Vegan" },
    { key: "fragranceFree", label: "Fragrance-free" },
    { key: "crueltyFree", label: "Cruelty-free" },
  ],
  sports: [
    { key: "waterproof", label: "Waterproof" },
    { key: "leakProof", label: "Leak-proof" },
    { key: "dishwasherSafe", label: "Dishwasher safe" },
    { key: "coldHours", label: "Keeps drinks cold", options: [["24", "24 hours+"], ["36", "36 hours+"]] },
  ],
  kids: [
    { key: "age", label: "Age", options: [["0-2", "0–2 years"], ["3-5", "3–5 years"], ["6-8", "6–8 years"], ["9-12", "9–12 years"]] },
    { key: "waterproof", label: "Waterproof" },
  ],
};

export const PRICE_BUCKETS: Record<CategoryKey | "all", [string, string][]> = {
  all: [["0-25", "Under $25"], ["25-50", "$25–$50"], ["50-100", "$50–$100"], ["100-250", "$100–$250"], ["250-99999", "$250+"]],
  clothing: [["0-30", "Under $30"], ["30-60", "$30–$60"], ["60-100", "$60–$100"], ["100-99999", "$100+"]],
  electronics: [["0-50", "Under $50"], ["50-100", "$50–$100"], ["100-300", "$100–$300"], ["300-99999", "$300+"]],
  home: [["0-30", "Under $30"], ["30-60", "$30–$60"], ["60-100", "$60–$100"], ["100-99999", "$100+"]],
  beauty: [["0-20", "Under $20"], ["20-40", "$20–$40"], ["40-80", "$40–$80"], ["80-99999", "$80+"]],
  sports: [["0-30", "Under $30"], ["30-60", "$30–$60"], ["60-120", "$60–$120"], ["120-99999", "$120+"]],
  kids: [["0-20", "Under $20"], ["20-40", "$20–$40"], ["40-99999", "$40+"]],
};

export function parseSpecs(raw: string | null | undefined): Specs {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Specs) : {};
  } catch {
    return {};
  }
}

export function splitTags(raw: string | null | undefined): string[] {
  return (raw ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

function trimNumber(n: number) {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

/** Human-readable value of a spec, e.g. "40 hours", "7 days", "Yes", "15.6 in". */
export function formatSpec(key: string, value: SpecValue | undefined): string {
  if (value === undefined || value === null || value === "") return "—";
  const def = SPECS[key];
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    if (key === "batteryHours" || key === "coldHours" || key === "hotHours" || key === "burnHours") {
      if (key === "batteryHours" && value < 1) return `${Math.round(value * 60)} minutes`;
      if (key === "batteryHours" && value >= 72) return `${trimNumber(value / 24)} days`;
      return `${trimNumber(value)} hours`;
    }
    if (key === "spf") return `SPF ${value}`;
    if (key === "weightG" && value >= 1000) return `${trimNumber(value / 1000)} kg`;
    if (key === "fitsLaptopIn" || key === "screenIn") return `${trimNumber(value)} inch`;
    if (key === "capacityL" && value < 1) return `${Math.round(value * 1000)} ml`;
    return def?.unit ? `${trimNumber(value)} ${def.unit}` : trimNumber(value);
  }
  return String(value);
}

/** A short badge for product cards, picked from the most telling spec. */
export function highlightFor(p: { category: string; specs: Specs; ageRange?: string | null }): string | null {
  const s = p.specs;
  if (p.category === "kids" && p.ageRange) return `Ages ${p.ageRange.replace(/\s*years?/, "")}`;
  if (s.noiseCancelling === true) return "Noise cancelling";
  if (typeof s.coldHours === "number" && s.coldHours >= 24) return `${s.coldHours}h cold`;
  if (s.waterproof === true) return "Waterproof";
  if (typeof s.batteryHours === "number" && s.batteryHours >= 24) return `${formatSpec("batteryHours", s.batteryHours)} battery`;
  if (typeof s.spf === "number") return `SPF ${s.spf}`;
  if (s.nonStick === true) return "Non-stick";
  if (s.vegan === true) return "Vegan";
  if (s.dishwasherSafe === true && p.category === "home") return "Dishwasher safe";
  return null;
}

// ---------------------------------------------------------------- sizes

/** How a product's sizes are measured. Used for "bigger" / "smaller" and size requests. */
export const SIZE_TYPES = ["", "letter", "shoe", "waist", "ml", "L", "GB", "in", "diameter", "lb", "bed", "toy"] as const;
export type SizeType = (typeof SIZE_TYPES)[number];

export const LETTER_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export function letterValue(size: string) {
  const i = (LETTER_SIZES as readonly string[]).indexOf(size.toUpperCase());
  return i >= 0 ? i + 1 : null;
}

// ---------------------------------------------------------------- illustration styles

export const ART_STYLES = [
  "tee", "hoodie", "jeans", "jacket", "dress", "sweater", "shirt", "runshoe", "sneaker", "boot", "socks", "leggings",
  "headphones", "earbuds", "headset", "laptop", "tablet", "watch", "band", "speaker", "powerbank", "mouse", "keyboard", "monitor", "laptopbag", "sleeve",
  "pan", "skillet", "cookware", "knife", "blender", "coffeemaker", "kettle", "airfryer", "containers", "towels", "duvet", "candle", "lamp",
  "jar", "tube", "dropper", "toothbrush", "hairdryer", "trimmer", "perfume", "lipbalm", "brushes", "giftbox",
  "bottle", "sportbottle", "tumbler", "mug", "yogamat", "dumbbell", "bands", "backpack", "tent", "sleepingbag", "helmet", "belt",
  "blocks", "robot", "plush", "train", "artkit", "scooter", "puzzle", "boardgame", "kidsbottle", "rccar", "rainboots",
] as const;

// ---------------------------------------------------------------- filters

const MATERIAL_FAMILIES: [RegExp, string][] = [
  [/cotton|linen/i, "Cotton & linen"],
  [/merino|wool|alpaca/i, "Wool"],
  [/leather|nubuck/i, "Leather"],
  [/rubber/i, "Rubber"],
  [/nylon|polyester|elastane|lycra|mesh|knit|crepe|synthetic|tpe|fleece/i, "Synthetic"],
  [/cast iron/i, "Cast iron"],
  [/stainless|steel/i, "Stainless steel"],
  [/aluminium|aluminum/i, "Aluminium"],
  [/glass/i, "Glass"],
  [/wood|bamboo|beech/i, "Wood"],
];

/** A short material family for filtering, e.g. "Wool" for "40% alpaca, 40% merino wool". */
export function materialFamily(material: SpecValue | undefined): string | null {
  if (typeof material !== "string") return null;
  return MATERIAL_FAMILIES.find(([re]) => re.test(material))?.[1] ?? null;
}

/** Does a product pass one attribute filter from the shop page? */
export function passesFilter(key: string, value: string, p: { specs: Specs; ageRange: string | null }) {
  if (key === "age") {
    const [lo, hi] = value.split("-").map(Number);
    const m = p.ageRange?.match(/(\d+)\D+(\d+)/);
    if (!m) return false;
    return Number(m[1]) <= hi && Number(m[2]) >= lo;
  }
  if (key === "material") return materialFamily(p.specs.material) === value;
  const def = SPECS[key];
  if (!def) return true;
  if (def.type === "bool") return p.specs[key] === true;
  if (def.type === "number") return typeof p.specs[key] === "number" && (p.specs[key] as number) >= Number(value);
  return String(p.specs[key] ?? "") === value;
}
