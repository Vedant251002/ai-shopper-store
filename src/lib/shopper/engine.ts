// The AI shopper's built-in engine. It reads a plain-English request, picks
// products from the real catalog by their specifications, sizes, stock and
// price, and writes a short answer. It works for every category in the store
// and needs no outside service, so it always works.
import { z } from "zod";
import { CATEGORY_KEYS, CATEGORY_LABELS, CATEGORY_SHORT, formatSpec, highlightFor, isCategory, SPECS, STORE, type CategoryKey, type Specs } from "../catalog-config";
import { compareProducts, type CompareRow } from "../compare";
import { shortMoney } from "../money";
import { POLICIES } from "../policies";

export interface CatalogVariant {
  id: number;
  size: string;
  sizeValue: number | null;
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
  kind: string;
  tagline: string;
  specs: Specs;
  tags: string[];
  ageRange: string | null;
  sizeType: string;
  rating: number;
  reviewCount: number;
  variants: CatalogVariant[];
}

const short = z.string().max(30);

export const querySchema = z.object({
  maxCents: z.number().int().positive().optional(),
  minCents: z.number().int().nonnegative().optional(),
  kinds: z.array(short).max(10).default([]),
  category: z.enum(CATEGORY_KEYS).optional(),
  uses: z.array(short).max(8).default([]),
  audience: z.enum(["men", "women", "teen"]).optional(),
  recipient: short.optional(),
  occasion: short.optional(),
  kids: z.boolean().optional(),
  age: z.number().int().min(0).max(18).optional(),
  gift: z.boolean().optional(),
  colors: z.array(short).max(5).default([]),
  sizeLetter: z.enum(["XS", "S", "M", "L", "XL", "XXL"]).optional(),
  numSize: z.number().min(1).max(60).optional(),
  inches: z.number().min(5).max(40).optional(),
  storageGb: z.number().int().min(16).max(8192).optional(),
  lb: z.number().int().min(1).max(200).optional(),
  bed: z.enum(["Twin", "Queen", "King"]).optional(),
  targetMl: z.number().int().positive().max(100000).optional(),
  minMl: z.number().int().positive().max(100000).optional(),
  maxMl: z.number().int().positive().max(100000).optional(),
  big: z.boolean().optional(),
  sizeType: short.optional(),
  minSizeValue: z.number().optional(),
  maxSizeValue: z.number().optional(),
  need: z.array(short).max(12).default([]),
  minSpec: z.record(short, z.number()).optional(),
  hot: z.boolean().optional(),
  cold: z.boolean().optional(),
  light: z.boolean().optional(),
  longBattery: z.boolean().optional(),
  cheapest: z.boolean().optional(),
  premium: z.boolean().optional(),
  toys: z.boolean().optional(),
  words: z.array(short).max(12).optional(),
  excludeIds: z.array(z.number().int()).max(80).default([]),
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

const emptyQuery = (): Query => ({ kinds: [], uses: [], colors: [], need: [], excludeIds: [] });

// ---------------------------------------------------------------- vocabulary

interface KindInfo {
  label: string;
  category: CategoryKey;
  kids?: string;
}

export const KINDS: Record<string, KindInfo> = {
  tshirt: { label: "T-shirts", category: "clothing" },
  hoodie: { label: "hoodies", category: "clothing" },
  jeans: { label: "jeans", category: "clothing" },
  jacket: { label: "jackets", category: "clothing" },
  dress: { label: "dresses", category: "clothing" },
  sweater: { label: "sweaters", category: "clothing" },
  shirt: { label: "shirts", category: "clothing" },
  "running-shoes": { label: "running shoes", category: "clothing" },
  sneakers: { label: "sneakers", category: "clothing" },
  boots: { label: "boots", category: "clothing", kids: "kids-boots" },
  socks: { label: "socks", category: "clothing" },
  leggings: { label: "leggings", category: "clothing" },
  headphones: { label: "headphones", category: "electronics", kids: "kids-headphones" },
  headset: { label: "gaming headsets", category: "electronics", kids: "kids-headphones" },
  earbuds: { label: "earbuds", category: "electronics", kids: "kids-headphones" },
  laptop: { label: "laptops", category: "electronics" },
  tablet: { label: "tablets", category: "electronics" },
  smartwatch: { label: "smartwatches", category: "electronics" },
  "fitness-tracker": { label: "fitness trackers", category: "electronics" },
  speaker: { label: "speakers", category: "electronics" },
  "power-bank": { label: "power banks", category: "electronics" },
  mouse: { label: "mice", category: "electronics" },
  keyboard: { label: "keyboards", category: "electronics" },
  monitor: { label: "monitors", category: "electronics" },
  "laptop-bag": { label: "laptop bags", category: "electronics" },
  "frying-pan": { label: "frying pans", category: "home" },
  "cookware-set": { label: "cookware sets", category: "home" },
  knife: { label: "kitchen knives", category: "home" },
  blender: { label: "blenders", category: "home" },
  "coffee-maker": { label: "coffee makers", category: "home" },
  kettle: { label: "kettles", category: "home" },
  "air-fryer": { label: "air fryers", category: "home" },
  "food-storage": { label: "food containers", category: "home" },
  towels: { label: "towels", category: "home" },
  bedding: { label: "bedding", category: "home" },
  candle: { label: "candles", category: "home" },
  lamp: { label: "lamps", category: "home" },
  moisturizer: { label: "moisturizers", category: "beauty" },
  sunscreen: { label: "sunscreens", category: "beauty" },
  serum: { label: "serums", category: "beauty" },
  toothbrush: { label: "toothbrushes", category: "beauty" },
  "hair-dryer": { label: "hair dryers", category: "beauty" },
  trimmer: { label: "trimmers", category: "beauty" },
  fragrance: { label: "fragrances", category: "beauty" },
  "lip-care": { label: "lip balms", category: "beauty" },
  "makeup-brushes": { label: "makeup brushes", category: "beauty" },
  "skincare-set": { label: "skincare sets", category: "beauty" },
  "water-bottle": { label: "water bottles", category: "sports", kids: "kids-bottle" },
  tumbler: { label: "tumblers and travel mugs", category: "sports", kids: "kids-bottle" },
  "yoga-mat": { label: "yoga mats", category: "sports" },
  dumbbells: { label: "dumbbells", category: "sports" },
  "resistance-bands": { label: "resistance bands", category: "sports" },
  backpack: { label: "backpacks", category: "sports" },
  tent: { label: "tents", category: "sports" },
  "sleeping-bag": { label: "sleeping bags", category: "sports" },
  helmet: { label: "helmets", category: "sports", kids: "kids-helmet" },
  "running-belt": { label: "running belts", category: "sports" },
  "building-blocks": { label: "building sets", category: "kids" },
  "robot-kit": { label: "robot kits", category: "kids" },
  plush: { label: "soft toys", category: "kids" },
  "train-set": { label: "train sets", category: "kids" },
  "art-set": { label: "art sets", category: "kids" },
  scooter: { label: "scooters", category: "kids" },
  puzzle: { label: "puzzles", category: "kids" },
  "board-game": { label: "board games", category: "kids" },
  "kids-bottle": { label: "kids bottles", category: "kids" },
  "rc-car": { label: "remote control cars", category: "kids" },
  "kids-boots": { label: "kids boots", category: "kids" },
  "kids-headphones": { label: "kids headphones", category: "kids" },
  "kids-helmet": { label: "kids helmets", category: "kids" },
};

/** Phrases that name a kind of product. Order matters: specific phrases first. */
const KIND_PATTERNS: [RegExp, string[]][] = [
  [/\b(laptop|computer) (bags?|backpacks?|sleeves?|cases?)\b|\bbags? (for|that fits?|to fit) (my |a )?(\d+(\.\d)? ?(inch|in|")? )?laptop\b/, ["laptop-bag"]],
  [/\b(gaming )?headsets?\b/, ["headset"]],
  [/\b(head ?phones?|over[- ]ear|on[- ]ear)\b/, ["headphones", "headset"]],
  [/\b(ear ?buds?|ear ?phones?|in[- ]ear)\b/, ["earbuds"]],
  [/\b(laptops?|notebook computers?)\b/, ["laptop"]],
  [/\btablets?\b/, ["tablet"]],
  [/\b(fitness (trackers?|bands?)|activity trackers?|step counters?)\b/, ["fitness-tracker"]],
  [/\b(smart ?watch(es)?|gps watch(es)?|sports? watch(es)?|watch(es)?)\b/, ["smartwatch"]],
  [/\bspeakers?\b/, ["speaker"]],
  [/\b(power ?banks?|portable chargers?|battery packs?|(phone )?chargers?|charg(e|ing) (my |a )?phone)\b/, ["power-bank"]],
  [/\b(mouse|mice)\b/, ["mouse"]],
  [/\bkeyboards?\b/, ["keyboard"]],
  [/\b(monitors?|computer screens?|displays?)\b/, ["monitor"]],
  [/\b(t-?shirts?|tees?)\b/, ["tshirt"]],
  [/\b(hoodies?|sweatshirts?)\b/, ["hoodie"]],
  [/\b(jeans|denim)\b/, ["jeans"]],
  [/\b(dress shirts?|button[- ]?(downs?|ups?)|work shirts?|oxford shirts?|shirts?)\b/, ["shirt"]],
  [/\bdress(es)?\b/, ["dress"]],
  [/\b(rain ?coats?|rain jackets?|jackets?|coats?)\b/, ["jacket"]],
  [/\b(sweaters?|jumpers?|knitwear|cardigans?|pullovers?)\b/, ["sweater"]],
  [/\b((trail )?running|jogging|road running) (shoes?|trainers?|sneakers?)\b|\brunners\b/, ["running-shoes"]],
  [/\b(rain ?boots|wellies|wellingtons)\b/, ["boots"]],
  [/\b(hiking |walking )?boots?\b/, ["boots"]],
  [/\b(sneakers?|trainers?)\b/, ["sneakers", "running-shoes"]],
  [/\bshoes?\b/, ["running-shoes", "sneakers", "boots"]],
  [/\bsocks?\b/, ["socks"]],
  [/\b(leggings|yoga pants|tights)\b/, ["leggings"]],
  [/\bpots and pans\b/, ["cookware-set", "frying-pan"]],
  [/\b(cookware( sets?)?|pot sets?|saucepans?|stock ?pots?|pots)\b/, ["cookware-set"]],
  [/\b(frying pans?|fry ?pans?|skillets?|pans?)\b/, ["frying-pan"]],
  [/\b(chef'?s? knife|kitchen knife|knives|knife)\b/, ["knife"]],
  [/\b(blenders?|smoothie makers?)\b/, ["blender"]],
  [/\b(coffee (makers?|machines?)|espresso machines?|drip coffee)\b/, ["coffee-maker"]],
  [/\bkettles?\b/, ["kettle"]],
  [/\bair ?fryers?\b/, ["air-fryer"]],
  [/\b(food (storage|containers?)|glass containers?|containers?|lunch ?box(es)?|meal prep)\b/, ["food-storage"]],
  [/\btowels?\b/, ["towels"]],
  [/\b(duvets?( covers?)?|bedding|bed ?sheets|comforters?|pillowcases?|bed linen)\b/, ["bedding"]],
  [/\bcandles?\b/, ["candle"]],
  [/\b(desk lamps?|lamps?|reading lights?)\b/, ["lamp"]],
  [/\b(moisturi[sz]ers?|face creams?|day creams?|moisturi[sz]ing creams?)\b/, ["moisturizer"]],
  [/\b(sunscreens?|sun ?creams?|sun ?block|sun lotion)\b/, ["sunscreen"]],
  [/\b(serums?|vitamin c)\b/, ["serum"]],
  [/\b(electric )?tooth ?brush(es)?\b/, ["toothbrush"]],
  [/\b(hair ?dryers?|blow ?dryers?)\b/, ["hair-dryer"]],
  [/\b(beard trimmers?|trimmers?|shavers?|clippers?)\b/, ["trimmer"]],
  [/\b(perfumes?|fragrances?|colognes?|eau de (parfum|toilette))\b/, ["fragrance"]],
  [/\b(lip ?balms?|lip care|chapsticks?)\b/, ["lip-care"]],
  [/\b(make-?up brush(es)?|brush sets?)\b/, ["makeup-brushes"]],
  [/\b(skin ?care (gift )?sets?|beauty (gift )?sets?|pamper (sets?|kits?)|gift sets?)\b/, ["skincare-set"]],
  [/\b(kids'? (water )?bottles?|sippy cups?)\b/, ["kids-bottle"]],
  [/\b(water bottles?|bottles?|flasks?)\b/, ["water-bottle"]],
  [/\b(tumblers?|travel mugs?|mugs?|coffee cups?|cups?)\b/, ["tumbler"]],
  [/\b(yoga mats?|exercise mats?|mats?)\b/, ["yoga-mat"]],
  [/\b(dumbbells?|free weights|kettlebells?)\b/, ["dumbbells"]],
  [/\b(resistance bands?|exercise bands?|workout bands?)\b/, ["resistance-bands"]],
  [/\b(hiking (backpacks?|packs?)|day ?packs?|rucksacks?)\b/, ["backpack"]],
  [/\bbackpacks?\b/, ["backpack", "laptop-bag"]],
  [/\btents?\b/, ["tent"]],
  [/\bsleeping bags?\b/, ["sleeping-bag"]],
  [/\b((bike|bicycle|cycling|scooter) )?helmets?\b/, ["helmet"]],
  [/\b(running belts?|waist packs?|bum bags?|fanny packs?)\b/, ["running-belt"]],
  [/\b(building (blocks|bricks|sets?)|bricks|blocks|construction toys?)\b/, ["building-blocks"]],
  [/\b(robots?|coding (kits?|toys?)|stem (kits?|toys?))\b/, ["robot-kit"]],
  [/\b(plush(ies)?|stuffed (animals?|toys?)|teddy( bears?)?|soft toys?|cuddly toys?)\b/, ["plush"]],
  [/\b(train sets?|toy trains?|wooden trains?|railway)\b/, ["train-set"]],
  [/\b(art (sets?|kits?|supplies)|crayons|paint sets?|drawing (sets?|kits?)|colou?ring)\b/, ["art-set"]],
  [/\bscooters?\b/, ["scooter"]],
  [/\b(jigsaws?|puzzles?)\b/, ["puzzle"]],
  [/\b(board ?games?|family games?|games? night|card games?)\b/, ["board-game"]],
  [/\b((remote control|rc) (cars?|trucks?)|toy cars?)\b/, ["rc-car"]],
];

/** Things the store doesn't sell. Asking for them is answered honestly and logged as unanswered. */
const NOT_SOLD = /\b(drones?|tvs?|televisions?|sofas?|couch(es)?|mattress(es)?|fridges?|refrigerators?|water filters?|printers?|cameras?|smart ?phones?|mobile phones?|cell ?phones?|vacuums?|microwaves?|washing machines?|guitars?|pianos?|furniture|sunglasses|jewel(le)?ry|necklaces?|handbags?|purses?|swimsuits?|swimwear|bikinis?|pet food|dog food|cat food|groceries|wine|books?|video games?|consoles?)\b/;

const CATEGORY_WORDS: [RegExp, CategoryKey][] = [
  [/\b(clothes|clothing|apparel|outfits?|fashion|wear)\b/, "clothing"],
  [/\b(electronics|gadgets?|tech|devices?)\b/, "electronics"],
  [/\b(kitchen|cookware|home goods|homeware|for the home|for my home|home decor|appliances?)\b/, "home"],
  [/\b(beauty|skin ?care|make-?up|personal care|grooming|toiletries)\b/, "beauty"],
  [/\b(sports?( gear)?|outdoors? gear|camping gear|fitness gear|workout gear)\b/, "sports"],
  [/\b(toys?|games for kids)\b/, "kids"],
];

const USES: Record<string, RegExp> = {
  running: /\b(run|runs|running|runner|jog|jogging|marathons?|5k|10k)\b/,
  gym: /\b(gym|work ?outs?|weight training|lifting|exercis(e|ing)|fitness|crossfit|hiit|training)\b/,
  yoga: /\b(yoga|pilates|stretching)\b/,
  hiking: /\b(hik(e|es|ing|er|ers)|trek(king)?|trails?|mountains?)\b/,
  camping: /\b(camp(ing|site|er|ers)?|campfire|festivals?|outdoors?)\b/,
  cycling: /\b(cycl(e|ing|ist)|bike rides?|biking|bikes?|bicycles?)\b/,
  travel: /\b(travel(l?ing)?|trips?|flights?|planes?|vacations?|holidays?|airports?|road ?trips?)\b/,
  commute: /\b(commut(e|es|ing|er)|bus|subway)\b/,
  office: /\b(office|desk|at work|for work|work from home|wfh|meetings?|workplace)\b/,
  school: /\b(school|college|uni|university|class(es|room)?|study(ing)?|homework|students?)\b/,
  gaming: /\b(gam(e|es|ing|er|ers)|esports)\b/,
  cooking: /\b(cook(ing|s)?|chefs?|bak(e|ing)|recipes?)\b/,
  coffee: /\b(coffee|tea|latte|espresso|cappuccino)\b/,
  sleep: /\b(sleep(ing)?|bed ?time|naps?)\b/,
  beach: /\b(beach|pool|swim(ming)?|summer|sunny|sun)\b/,
  winter: /\b(winter|cold weather|snow|freezing|chilly)\b/,
  rain: /\b(rain(y)?|wet weather|downpours?|storms?)\b/,
  party: /\b(party|parties|barbecues?|bbq|picnics?)\b/,
  creative: /\b(creative|arts? and crafts|drawing|crafts?)\b/,
};

/** Product tags that satisfy a use. */
const USE_TAGS: Record<string, string[]> = {
  gym: ["gym", "home workout"],
  coffee: ["coffee", "tea"],
  commute: ["commute", "travel"],
};

const USE_PHRASE: Record<string, string> = {
  running: "running",
  gym: "the gym",
  yoga: "yoga",
  hiking: "hiking",
  camping: "camping",
  cycling: "cycling",
  travel: "travel",
  commute: "the commute",
  office: "the office",
  school: "school",
  gaming: "gaming",
  cooking: "cooking",
  coffee: "coffee and tea",
  sleep: "better sleep",
  beach: "sunny days",
  winter: "cold weather",
  rain: "rainy days",
  party: "parties",
  creative: "creative play",
};

const RECIPIENTS: [RegExp, { audience?: "men" | "women"; kids?: boolean; age?: number; label: string; tag?: string }][] = [
  [/\b(newborn|new baby|baby shower)\b/, { kids: true, age: 0, label: "a baby" }],
  [/\b(baby|infant)\b/, { kids: true, age: 1, label: "a baby" }],
  [/\b(toddlers?)\b/, { kids: true, age: 2, label: "a toddler" }],
  [/\b(dad|father|daddy|grandpa|grandfather|granddad)\b/, { audience: "men", label: "your dad", tag: "dad" }],
  [/\b(husband|boyfriend|brother|uncle|him|guys?|men|man)\b/, { audience: "men", label: "him" }],
  [/\b(mom|mum|mother|mommy|mummy|grandma|grandmother|granny)\b/, { audience: "women", label: "your mom", tag: "mom" }],
  [/\b(wife|girlfriend|sister|aunt|her|ladies|lady|women|woman)\b/, { audience: "women", label: "her" }],
  [/\b(sons?|daughters?|kids?|child|children|boys?|girls?|little ones?|grandsons?|granddaughters?|nephews?|nieces?)\b/, { kids: true, label: "kids" }],
  [/\b(friends?|coworkers?|co-workers?|colleagues?|boss|teachers?|neighbou?rs?|hosts?|someone)\b/, { label: "a friend" }],
];

const OCCASIONS: [RegExp, string][] = [
  [/\b(birthdays?|bday)\b/, "birthday"],
  [/\b(christmas|xmas|holiday gifts?|holiday season)\b/, "christmas"],
  [/\b(anniversary|valentine'?s?)\b/, "anniversary"],
  [/\b(wedding|newlyweds?|engagement)\b/, "wedding"],
  [/\b(house ?warming|new home|new house|new apartment|moving in)\b/, "housewarming"],
  [/\b(stocking (stuffers?|fillers?)|secret santa)\b/, "stocking"],
  [/\b(graduation|graduate)\b/, "graduation"],
  [/\bfather'?s day\b/, "fathers-day"],
  [/\bmother'?s day\b/, "mothers-day"],
  [/\bback to school\b/, "back-to-school"],
];

const OCCASION_PHRASE: Record<string, string> = {
  birthday: "a birthday",
  christmas: "the holidays",
  anniversary: "an anniversary",
  wedding: "a wedding",
  housewarming: "a housewarming",
  stocking: "a stocking filler",
  graduation: "a graduation",
  "fathers-day": "Father's Day",
  "mothers-day": "Mother's Day",
  "back-to-school": "back to school",
};

/** Yes/no features a shopper can insist on, with the words that ask for them. */
const NEEDS: [RegExp, string][] = [
  [/\b(noise[- ]?cancel(l)?(ing|ling|ation|er)?|anc)\b/, "noiseCancelling"],
  [/\bwater ?proof\b/, "waterproof"],
  [/\b(water[- ]?resistant|sweat[- ]?proof|splash[- ]?proof|sweat resistant)\b/, "waterResistant"],
  [/\b(wireless|bluetooth|cordless)\b/, "wireless"],
  [/\bdishwasher\b/, "dishwasherSafe"],
  [/\bnon[- ]?stick\b/, "nonStick"],
  [/\binduction\b/, "inductionReady"],
  [/\b(leak[- ]?proof|won'?t leak|doesn'?t leak|no leaks|spill[- ]?proof)\b/, "leakProof"],
  [/\bvegan\b/, "vegan"],
  [/\bcruelty[- ]?free\b/, "crueltyFree"],
  [/\b(fragrance[- ]?free|unscented|no fragrance|sensitive skin)\b/, "fragranceFree"],
];

const NEED_PHRASE: Record<string, string> = {
  noiseCancelling: "active noise cancelling",
  waterproof: "fully waterproof",
  waterResistant: "water resistant",
  wireless: "wireless",
  dishwasherSafe: "dishwasher safe",
  nonStick: "non-stick",
  inductionReady: "works on induction",
  leakProof: "leak-proof",
  vegan: "vegan",
  crueltyFree: "cruelty-free",
  fragranceFree: "fragrance-free",
};

export const COLOR_FAMILIES: Record<string, string[]> = {
  black: ["black", "midnight", "charcoal", "graphite", "onyx"],
  white: ["white", "glacier", "frost", "ivory", "arctic"],
  green: ["green", "sage", "forest", "dino", "lime", "seafoam", "olive", "emerald", "mint", "teal"],
  blue: ["blue", "navy", "ocean", "sky", "cobalt", "indigo", "teal"],
  pink: ["pink", "blush", "bubblegum", "rose", "coral"],
  orange: ["orange", "sunset", "copper", "terracotta", "ember", "coral", "amber"],
  grey: ["grey", "gray", "slate", "titanium", "steel", "silver", "stone", "gunmetal", "storm"],
  purple: ["purple", "lavender", "galaxy", "violet", "lilac", "plum"],
  yellow: ["yellow", "sunny", "mustard", "gold", "hi-vis"],
  red: ["red", "crimson", "racing"],
  brown: ["brown", "espresso", "walnut", "camel", "tan", "honey", "chocolate"],
  beige: ["beige", "sand", "oat", "oatmeal", "cream", "natural", "tan", "ivory"],
};

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16 };

/** Distinctive words matched against product names and taglines for a small boost. */
const STOP = new Set(["that", "this", "with", "what", "want", "need", "have", "your", "good", "best", "something", "some", "please", "would", "like", "looking", "for", "from", "under", "below", "over", "about", "around", "less", "more", "than", "very", "really", "much", "which", "show", "find", "keep", "keeps", "stays", "they", "them", "will", "does", "dollars", "bucks", "year", "years", "olds", "gift", "gifts", "present"]);

function norm(s: string) {
  return s.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
}

function dollars(s: string) {
  return Math.round(parseFloat(s.replace(/,/g, "")) * 100);
}

// ---------------------------------------------------------------- parsing

export function parseBudget(text: string): { maxCents?: number; minCents?: number } {
  const t = norm(text);
  const n = "(\\d[\\d,]*(?:\\.\\d+)?)";
  let m = t.match(new RegExp(`between \\$?\\s*${n}\\s*(?:and|-|to)\\s*\\$?\\s*${n}`));
  if (m) return { minCents: dollars(m[1]), maxCents: dollars(m[2]) };
  m = t.match(new RegExp(`\\$\\s*${n}\\s*(?:-|to)\\s*\\$?\\s*${n}`));
  if (m) return { minCents: dollars(m[1]), maxCents: dollars(m[2]) };
  m = t.match(new RegExp(`\\b(?:under|below|less than|cheaper than|max(?:imum)?|up to|no more than|within|at most|not over|not more than|budget(?: is| of)?|spend(?:ing)?)\\s*(?:of\\s*|about\\s*|around\\s*)?\\$?\\s*${n}(?!\\s*(?:inch|in\\b|"|gb|tb|ml|l\\b|lb|hours?|h\\b|mm|year|pieces?|people))`));
  if (m) return { maxCents: dollars(m[1]) };
  m = t.match(new RegExp(`\\b(?:over|above|more than|at least|minimum)\\s*\\$\\s*${n}`));
  if (m) return { minCents: dollars(m[1]) };
  m = t.match(new RegExp(`\\b(?:around|about|roughly)\\s*\\$\\s*${n}`));
  if (m) return { maxCents: Math.round(dollars(m[1]) * 1.15) };
  m = t.match(new RegExp(`\\$\\s*${n}`));
  if (m) return { maxCents: dollars(m[1]) };
  m = t.match(new RegExp(`\\b${n}\\s*(?:dollars|bucks|usd)\\b`));
  if (m) return { maxCents: dollars(m[1]) };
  return {};
}

/** Liquid or bag capacity ("1L", "750 ml", "24 oz", "30 litre backpack"). */
export function parseCapacity(text: string): { targetMl?: number; big?: boolean } {
  const t = norm(text);
  const m = t.match(/\b(\d+(?:\.\d+)?)\s*(ml|milli ?lit(?:er|re)s?|l|lit(?:er|re)s?|oz|ounces?)\b/);
  if (m) {
    const n = parseFloat(m[1]);
    const unit = m[2];
    let ml = unit.startsWith("m") ? n : unit === "l" || unit.startsWith("lit") ? n * 1000 : n * 29.57;
    ml = Math.round(ml);
    if (ml >= 20 && ml <= 100000) return { targetMl: ml };
  }
  if (/\b(big|large|huge|biggest|largest|lots of water|family[- ]size(d)?)\b/.test(t)) return { big: true };
  return {};
}

const LETTER_WORDS: Record<string, "XS" | "S" | "M" | "L" | "XL" | "XXL"> = { xs: "XS", "extra small": "XS", s: "S", small: "S", m: "M", medium: "M", l: "L", large: "L", xl: "XL", "extra large": "XL", xxl: "XXL", "2xl": "XXL" };

export function parseSize(text: string, clothingContext: boolean): Pick<Query, "sizeLetter" | "numSize" | "inches" | "storageGb" | "lb" | "bed"> {
  const t = norm(text);
  const out: ReturnType<typeof parseSize> = {};
  const letter =
    t.match(/\bsize\s+(xs|xxl|2xl|xl|s|m|l|extra small|small|medium|large|extra large)\b/) ??
    t.match(/\b(?:in (?:a |an )?|an? )(xs|xxl|2xl|xl|extra small|extra large)\b/) ??
    t.match(/\b(xxl|2xl|xl|xs)\b/) ??
    (clothingContext ? t.match(/\b(?:in (?:a |an )?|an? |^)(extra small|extra large|small|medium|large)\b/) : null) ??
    (clothingContext ? t.match(/\b(medium)\b/) : null);
  if (letter) out.sizeLetter = LETTER_WORDS[letter[1]];
  const num = t.match(/\b(?:size|us|uk|eu|waist)\s*(\d{1,2}(?:\.5)?)\b/) ?? t.match(/\b(\d{2})\s*(?:waist|inch waist)\b/);
  if (num) out.numSize = Number(num[1]);
  const inch = t.match(/\b(\d{1,2}(?:\.\d)?)\s*(?:-\s*)?(?:inch(?:es)?|")/);
  if (inch) out.inches = Number(inch[1]);
  const gb = t.match(/\b(\d{2,4})\s*gb\b/) ?? t.match(/\b(\d)\s*tb\b/);
  if (gb) out.storageGb = /tb/.test(gb[0]) ? Number(gb[1]) * 1024 : Number(gb[1]);
  const lb = t.match(/\b(\d{1,3})\s*(?:lb|lbs|pounds?)\b/);
  if (lb) out.lb = Number(lb[1]);
  const bed = t.match(/\b(twin|queen|king)(?:[- ]size(d)?)?\b/);
  if (bed) out.bed = (bed[1][0].toUpperCase() + bed[1].slice(1)) as "Twin" | "Queen" | "King";
  return out;
}

export function parseColors(text: string): string[] {
  const t = norm(text);
  const found: string[] = [];
  for (const [family, words] of Object.entries(COLOR_FAMILIES)) {
    if (words.some((w) => new RegExp(`\\b${w}\\b`).test(t))) found.push(family);
  }
  // "teal" belongs to two families; keep whichever the shopper meant first.
  return found.slice(0, 5);
}

/** Kinds of product named in the text, with the matched words blanked out. */
export function findKinds(text: string): { kinds: string[]; rest: string } {
  let rest = ` ${text} `;
  const kinds: string[] = [];
  for (const [re, ks] of KIND_PATTERNS) {
    const g = new RegExp(re.source, "g");
    if (g.test(rest)) {
      for (const k of ks) if (!kinds.includes(k)) kinds.push(k);
      rest = rest.replace(new RegExp(re.source, "g"), " ");
    }
  }
  return { kinds, rest };
}

export function parseQuery(text: string, hint?: Query): Query {
  const t = norm(text);
  const q: Query = { ...emptyQuery(), ...parseBudget(t) };
  const { kinds, rest } = findKinds(t);
  q.kinds = kinds;

  for (const [re, occ] of OCCASIONS) if (re.test(rest)) q.occasion = occ;
  for (const [use, re] of Object.entries(USES)) if (re.test(rest)) q.uses.push(use);
  if (q.occasion === "back-to-school" && !q.uses.includes("school")) q.uses.push("school");

  // Who it's for.
  const age = rest.match(/\b(\d{1,2})\s*(?:-\s*|\s)?(?:years?|yrs?|yo)(?:[- ]?olds?)?\b/) ?? rest.match(/\b(?:aged?|ages)\s*(\d{1,2})\b/) ?? rest.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen)[- ](?:years?|yr)[- ]olds?\b/);
  if (age) q.age = NUMBER_WORDS[age[1]] ?? Number(age[1]);
  for (const [re, r] of RECIPIENTS) {
    if (!re.test(rest)) continue;
    if (r.kids) q.kids = true;
    if (r.age !== undefined && q.age === undefined) q.age = r.age;
    if (r.audience && !q.audience) q.audience = r.audience;
    if (!q.recipient) q.recipient = r.tag ?? r.label;
    if (r.label !== "kids" && r.label !== "a baby" && r.label !== "a toddler") q.gift = true;
  }
  if (/\bteen(s|ager|agers|age)?\b/.test(rest)) {
    q.audience = "teen";
    q.recipient = "a teenager";
  }
  if (q.age !== undefined) {
    if (q.age >= 13) {
      q.kids = undefined;
      q.audience = "teen";
    } else q.kids = true;
  }
  if (q.kids && q.audience !== "teen") q.audience = undefined;
  if (q.occasion === "fathers-day") q.audience = "men";
  if (q.occasion === "mothers-day") q.audience = "women";
  if (/\b(gifts?|presents?|surprise|treat for|stocking)\b/.test(rest) || q.occasion) q.gift = true;
  if (q.occasion === "stocking" && q.maxCents === undefined) q.maxCents = 3000;

  // Category words ("electronics", "toys", "something for the kitchen").
  if (!q.kinds.length) {
    for (const [re, cat] of CATEGORY_WORDS) if (re.test(rest)) q.category = cat;
  }

  // Sizes and capacity.
  const clothing = q.kinds.some((k) => KINDS[k]?.category === "clothing") || q.category === "clothing" || (!q.kinds.length && !!hint && (hint.kinds.some((k) => KINDS[k]?.category === "clothing" || k === "helmet" || k === "kids-helmet") || hint.category === "clothing"));
  Object.assign(q, parseSize(t, clothing));
  if (!q.sizeLetter) Object.assign(q, parseCapacity(rest));
  else if (/\b(big|bigger|larger)\b/.test(rest)) q.big = true;

  // Features and spec minimums.
  for (const [re, key] of NEEDS) if (re.test(t) && !q.need.includes(key)) q.need.push(key);
  if (q.need.includes("waterproof")) q.need = q.need.filter((k) => k !== "waterResistant");
  if (q.need.includes("fragranceFree") && /sensitive skin/.test(t) && !q.kinds.length) q.category = "beauty";
  const min: Record<string, number> = {};
  const drinkware = !q.kinds.length || q.kinds.some((k) => ["water-bottle", "tumbler", "kids-bottle"].includes(k));
  const battery = t.match(/\b(\d{1,3})\s*(?:\+\s*)?(?:hours?|hrs?|h)\b(?:\s*(?:of\s*)?(?:battery|playback|play time|charge))/) ?? t.match(/\bbattery(?: life)?(?: of| over| at least| more than|:)?\s*(\d{1,3})\s*(?:\+\s*)?(?:hours?|hrs?|h)\b/);
  if (battery) min.batteryHours = Number(battery[1]);
  const days = t.match(/\b(\d{1,2})\s*(?:\+\s*)?days?\b(?:\s*(?:of\s*)?(?:battery|charge))/) ?? t.match(/\bbattery(?: life)?(?: of| over| at least| more than)?\s*(\d{1,2})\s*days?\b/);
  if (days) min.batteryHours = Number(days[1]) * 24;
  if (/\b(long|great|good|all[- ]day|big) battery( life)?\b|\blasts? (all day|for days|ages)\b|\b(battery|charge) (that )?lasts\b/.test(t) && !min.batteryHours) q.longBattery = true;
  if (drinkware) {
    if (/\b(all|whole|full|entire) day\b|\b(24|36|48) ?(h|hrs?|hours?)\b|\bovernight\b|\bice[- ]cold\b|\bstill cold\b|\bstays? cold all\b|\btwo days\b|\b2 days\b/.test(t) && /\b(cold|ice|icy|chilled|cool|water|drinks?|bottle|tumbler)\b/.test(t)) {
      const h = t.match(/\b(24|36|48) ?(?:h|hrs?|hours?)\b/);
      min.coldHours = h ? Number(h[1]) : 24;
    }
    if (/\bkeeps? (it |water |drinks? |things )?(cold|cool|chilled)\b/.test(t) && !min.coldHours) min.coldHours = 12;
    if (/\b(cold|chilled|icy|iced|ice)\b/.test(t) && !/\bcold weather\b/.test(t)) q.cold = true;
    if (/\bkeeps? (it |coffee |tea |drinks? )?(hot|warm)\b|\bhot (drinks?|coffee|tea|soup)\b/.test(t) || (q.kinds.some((k) => k === "tumbler" || k === "water-bottle") && /\b(coffee|tea)\b/.test(t))) q.hot = true;
    if (q.hot) min.hotHours = 6;
  }
  const spf = t.match(/\bspf\s*(\d{2})\b/);
  if (spf) min.spf = Number(spf[1]);
  const sleeps = t.match(/\b(\d)[- ]?(?:person|people|man)\b/);
  if (sleeps && q.kinds.includes("tent")) min.sleeps = Number(sleeps[1]);
  const ram = t.match(/\b(\d{1,2})\s*gb\s*(?:of\s*)?(?:ram|memory)\b/);
  if (ram) {
    min.ramGb = Number(ram[1]);
    if (q.storageGb === Number(ram[1])) q.storageGb = undefined;
  }
  if (Object.keys(min).length) q.minSpec = min;

  if (/\b(cheapest|least expensive|lowest price|most affordable|inexpensive|on a budget|budget[- ]friendly|cheap)\b/.test(t)) q.cheapest = true;
  if (/\b(premium|high[- ]end|luxury|top of the line|money is no object|the best money can buy)\b/.test(t)) q.premium = true;
  if (/\b(light ?weight|lightest|ultra ?light|not heavy|weighs? less|featherweight|portable)\b/.test(t)) q.light = true;

  // Kids: switch adult kinds to their kids version where one exists.
  if (q.kids && q.kinds.length) q.kinds = [...new Set(q.kinds.map((k) => KINDS[k]?.kids ?? k))];
  if (q.kids && !q.kinds.length && !q.category) q.category = "kids";
  if (/\btoys?\b/.test(rest) && !q.kinds.length) {
    q.toys = true;
    q.category = "kids";
  }

  q.colors = parseColors(rest);
  const words = rest.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w)).slice(0, 12);
  if (words.length) q.words = words;
  return q;
}

function hasSignals(q: Query) {
  return !!(
    q.maxCents || q.minCents || q.kinds.length || q.category || q.uses.length || q.gift || q.kids || q.audience || q.colors.length || q.need.length ||
    q.minSpec || q.cheapest || q.premium || q.targetMl || q.sizeLetter || q.numSize || q.inches || q.storageGb || q.light || q.longBattery || q.hot
  );
}

function strongSignals(q: Query) {
  return !!(q.maxCents || q.minCents || q.uses.length || q.gift || q.kids || q.kinds.length || q.category || q.need.length || q.minSpec);
}

// ---------------------------------------------------------------- mentions

const ALIAS_STOP = new Set(["everyday", "daily", "glow", "precision", "balance", "resistance", "world", "art", "crew", "merino", "lip", "calm", "little", "charge", "shell", "stack", "arc", "crisp", "morning", "whirl", "heritage", "halo", "amber", "linen", "commuter", "pebble", "sprint", "tempo", "metro", "oxford", "zoom", "turbo", "pulse", "stride", "vector", "clarity", "slate", "tactile", "explorer", "softtouch", "five"]);

function aliasesFor(catalog: CatalogProduct[]) {
  const firstWord = (p: CatalogProduct) => norm(p.shortName).split(" ")[0];
  const counts = new Map<string, number>();
  for (const p of catalog) counts.set(firstWord(p), (counts.get(firstWord(p)) ?? 0) + 1);
  return (p: CatalogProduct) => {
    const w = firstWord(p);
    return counts.get(w) === 1 && w.length >= 4 && w !== norm(p.shortName) && !ALIAS_STOP.has(w) ? [w] : [];
  };
}

/** Finds products named in the message, longest names first ("Aurora Lite" before "Aurora"). */
export function findMentions(text: string, catalog: CatalogProduct[]): CatalogProduct[] {
  const clean = (s: string) => ` ${norm(s).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim()} `;
  let t = clean(text);
  const alias = aliasesFor(catalog);
  const names = catalog
    .flatMap((p) => [p.name, p.shortName, ...alias(p)].map((n) => ({ p, n: clean(n) })))
    .sort((a, b) => b.n.length - a.n.length);
  const found: { p: CatalogProduct; at: number }[] = [];
  for (const { p, n } of names) {
    const idx = t.indexOf(n);
    if (idx >= 0) {
      if (!found.some((f) => f.p === p)) found.push({ p, at: idx });
      t = t.slice(0, idx) + " ".repeat(n.length - 1) + t.slice(idx + n.length - 1);
    }
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.p);
}

// ---------------------------------------------------------------- matching

function variantLabel(v: CatalogVariant) {
  return [v.size !== "One size" ? v.size : null, v.color || null].filter(Boolean).join(" · ");
}

function colorMatches(color: string, families: string[]) {
  const c = color.toLowerCase();
  return !!c && families.some((f) => (COLOR_FAMILIES[f] ?? [f]).some((w) => c.includes(w)));
}

function parseAgeRange(r: string | null): [number, number] | null {
  if (!r) return null;
  const m = r.match(/(\d+)\D+(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/** Capacity of a variant in millilitres, if the product has one. */
function mlOf(p: CatalogProduct, v: CatalogVariant): number | null {
  if (p.sizeType === "ml" && v.sizeValue) return v.sizeValue;
  if (p.sizeType === "L" && v.sizeValue) return v.sizeValue * 1000;
  if (typeof p.specs.capacityL === "number") return p.specs.capacityL * 1000;
  return null;
}

function hasNeed(p: CatalogProduct, need: string) {
  if (need === "waterResistant") return p.specs.waterproof === true || !!p.specs.waterResistance;
  return p.specs[need] === true;
}

function variantFits(p: CatalogProduct, v: CatalogVariant, q: Query) {
  if (v.stock <= 0) return false;
  if (q.maxCents !== undefined && v.priceCents > q.maxCents) return false;
  if (q.minCents !== undefined && v.priceCents < q.minCents) return false;
  if (q.sizeLetter && p.sizeType === "letter" && v.size !== q.sizeLetter) return false;
  if (q.numSize && (p.sizeType === "shoe" || p.sizeType === "waist") && Number(v.size) !== q.numSize) return false;
  if (q.storageGb && p.sizeType === "GB" && (v.sizeValue ?? 0) < q.storageGb) return false;
  if (q.inches && p.sizeType === "in" && ((v.sizeValue ?? 0) < q.inches || (v.sizeValue ?? 0) > q.inches + 2.5)) return false;
  if (q.lb && p.sizeType === "lb" && (v.sizeValue ?? 0) < q.lb) return false;
  if (q.bed && p.sizeType === "bed" && v.size !== q.bed) return false;
  const ml = mlOf(p, v);
  if (q.targetMl && (!ml || ml < q.targetMl * 0.8 || ml > q.targetMl * 1.25)) return false;
  if (q.minMl && (!ml || ml < q.minMl)) return false;
  if (q.maxMl && (!ml || ml > q.maxMl)) return false;
  if (q.sizeType) {
    if (p.sizeType !== q.sizeType || v.sizeValue == null) return false;
    if (q.minSizeValue !== undefined && v.sizeValue < q.minSizeValue) return false;
    if (q.maxSizeValue !== undefined && v.sizeValue > q.maxSizeValue) return false;
  }
  return true;
}

const NOT_TOYS = new Set(["kids-bottle", "kids-boots", "kids-helmet", "kids-headphones"]);

function kidsKindsOnly(q: Query) {
  return !q.kinds.length || q.kinds.every((k) => KINDS[k]?.category === "kids");
}

function productFits(p: CatalogProduct, q: Query) {
  if (q.excludeIds.includes(p.id)) return false;
  if (q.kinds.length && !q.kinds.includes(p.kind)) return false;
  if (q.category && p.category !== q.category) return false;
  const range = parseAgeRange(p.ageRange);
  if (q.kids) {
    if (kidsKindsOnly(q) && p.category !== "kids") return false;
    if (q.age !== undefined && range && (q.age < range[0] || q.age > range[1])) return false;
  } else if (p.category === "kids" && !q.kinds.length && q.category !== "kids") {
    // Toys only come up for adults when they ask for toys, or for a teen they fit.
    if (!(q.audience === "teen" && range && (q.age ?? 14) <= range[1] && (q.age ?? 14) >= range[0])) return false;
  }
  if (q.toys && NOT_TOYS.has(p.kind)) return false;
  if (q.audience === "men" && p.tags.includes("women")) return false;
  if (q.audience === "women" && p.tags.includes("men")) return false;
  for (const need of q.need) if (!hasNeed(p, need)) return false;
  for (const [key, min] of Object.entries(q.minSpec ?? {})) {
    const v = p.specs[key];
    if (typeof v !== "number" || v < min) return false;
  }
  if (q.inches && p.sizeType !== "in") {
    if (typeof p.specs.fitsLaptopIn === "number" && p.specs.fitsLaptopIn < q.inches) return false;
    if (typeof p.specs.screenIn === "number" && Math.abs(p.specs.screenIn - q.inches) > 1) return false;
    if (q.kinds.includes("laptop-bag") && p.specs.fitsLaptopIn === undefined) return false;
  }
  return true;
}

function pickVariant(p: CatalogProduct, q: Query): CatalogVariant | null {
  const fits = p.variants.filter((v) => variantFits(p, v, q));
  if (!fits.length) return null;
  const target = q.targetMl ?? (q.big ? Infinity : null);
  return [...fits].sort((a, b) => {
    if (q.cheapest && a.priceCents !== b.priceCents) return a.priceCents - b.priceCents;
    const ca = q.colors.length && colorMatches(a.color, q.colors) ? 0 : 1;
    const cb = q.colors.length && colorMatches(b.color, q.colors) ? 0 : 1;
    if (ca !== cb) return ca - cb;
    if (target !== null) {
      const da = Math.abs((mlOf(p, a) ?? 0) - target);
      const db = Math.abs((mlOf(p, b) ?? 0) - target);
      if (da !== db) return target === Infinity ? (mlOf(p, b) ?? 0) - (mlOf(p, a) ?? 0) : da - db;
    }
    if (p.sizeType === "letter" && !q.sizeLetter) {
      // Default to a middle size for clothing.
      const ma = Math.abs((a.sizeValue ?? 3) - 3);
      const mb = Math.abs((b.sizeValue ?? 3) - 3);
      if (ma !== mb) return ma - mb;
    }
    if (p.sizeType === "ml" && !q.targetMl && !q.big) {
      const da = Math.abs((a.sizeValue ?? 750) - 750);
      const db = Math.abs((b.sizeValue ?? 750) - 750);
      if (da !== db) return da - db;
    }
    if (a.priceCents !== b.priceCents) return a.priceCents - b.priceCents;
    return b.stock - a.stock;
  })[0];
}

function tagsForUse(use: string) {
  return USE_TAGS[use] ?? [use];
}

function matchesUse(p: CatalogProduct, use: string) {
  return tagsForUse(use).some((t) => p.tags.includes(t));
}

function score(p: CatalogProduct, v: CatalogVariant, q: Query, boostIds: number[]) {
  let s = p.rating;
  s += q.uses.filter((u) => matchesUse(p, u)).length * 3;
  if (q.cold && typeof p.specs.coldHours === "number") s += p.specs.coldHours / 12;
  if (q.minSpec?.coldHours && typeof p.specs.coldHours === "number") s += (p.specs.coldHours - q.minSpec.coldHours) / 12;
  if (q.hot && typeof p.specs.hotHours === "number") s += p.specs.hotHours / 6;
  if (q.longBattery && typeof p.specs.batteryHours === "number") s += Math.log2(1 + p.specs.batteryHours) / 2;
  if (q.minSpec?.batteryHours && typeof p.specs.batteryHours === "number") s += Math.log2(1 + p.specs.batteryHours) / 3;
  if (q.light && typeof p.specs.weightG === "number") s += Math.max(-2, (400 - p.specs.weightG) / 120);
  if (q.premium) s += Math.log10(v.priceCents) - 3;
  if (q.gift) {
    s += p.rating - 4 + Math.log10(1 + p.reviewCount) / 2 + (p.tags.includes("gift") ? 2 : 0);
    if (q.recipient && p.tags.includes(q.recipient)) s += 2.5;
  }
  if (q.occasion && p.tags.includes(q.occasion)) s += 2;
  if (q.audience === "teen" && p.tags.includes("teen")) s += 2;
  if (q.colors.length) s += colorMatches(v.color, q.colors) ? 4 : -3;
  if (q.kids && q.age !== undefined) {
    const r = parseAgeRange(p.ageRange);
    if (r) s += 1 - Math.min(1, (r[1] - r[0]) / 20); // prefer toys made for that age
  }
  if (boostIds.includes(p.id)) s += 2;
  const text = `${p.name} ${p.tagline} ${p.kind}`.toLowerCase();
  s += (q.words ?? []).filter((w) => text.includes(w)).length * 0.8;
  return s;
}

interface Ranked {
  p: CatalogProduct;
  v: CatalogVariant;
  s: number;
}

export function rankProducts(catalog: CatalogProduct[], q: Query, boostIds: number[] = []): Ranked[] {
  let picks: Ranked[] = [];
  for (const p of catalog) {
    if (!productFits(p, q)) continue;
    const v = pickVariant(p, q);
    if (!v) continue;
    picks.push({ p, v, s: score(p, v, q, boostIds) });
  }
  // When the shopper names a use, prefer products made for it.
  if (q.uses.length) {
    const matching = picks.filter((x) => q.uses.some((u) => matchesUse(x.p, u)));
    if (matching.length) picks = matching;
  }
  if (q.cheapest) return picks.sort((a, b) => a.v.priceCents - b.v.priceCents || b.s - a.s);
  return picks.sort((a, b) => b.s - a.s || a.v.priceCents - b.v.priceCents);
}

/** Top picks, mixing kinds of product when the shopper didn't name one. */
function topPicks(picks: Ranked[], q: Query, n = 3): Ranked[] {
  if (q.kinds.length || q.cheapest) return picks.slice(0, n);
  const out: Ranked[] = [];
  for (const x of picks) {
    if (out.length >= n) break;
    if (out.some((o) => o.p.kind === x.p.kind)) continue;
    out.push(x);
  }
  for (const x of picks) if (out.length < n && !out.includes(x)) out.push(x);
  return out;
}

// ---------------------------------------------------------------- wording

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function list(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function reasonFor(p: CatalogProduct, v: CatalogVariant, q: Query) {
  const bits: string[] = [];
  for (const need of q.need) if (hasNeed(p, need)) bits.push(need === "waterResistant" && p.specs.waterResistance ? String(p.specs.waterResistance).toLowerCase() : NEED_PHRASE[need]);
  const min = q.minSpec ?? {};
  if ((min.coldHours || q.cold) && typeof p.specs.coldHours === "number") bits.push(`keeps drinks cold for ${p.specs.coldHours} hours`);
  if ((min.hotHours || q.hot) && typeof p.specs.hotHours === "number") bits.push(`keeps drinks hot for ${p.specs.hotHours} hours`);
  if ((min.batteryHours || q.longBattery) && typeof p.specs.batteryHours === "number") bits.push(`${formatSpec("batteryHours", p.specs.batteryHours)} of battery`);
  if (min.spf && typeof p.specs.spf === "number") bits.push(`SPF ${p.specs.spf}`);
  if (min.ramGb && typeof p.specs.ramGb === "number") bits.push(`${p.specs.ramGb} GB of memory`);
  if (q.inches && typeof p.specs.fitsLaptopIn === "number") bits.push(`fits laptops up to ${p.specs.fitsLaptopIn} inch`);
  if (q.inches && p.sizeType === "in") bits.push(`the ${v.size} size fits your laptop`);
  if (q.inches && typeof p.specs.screenIn === "number") bits.push(`${p.specs.screenIn}-inch screen`);
  if ((q.sizeLetter && p.sizeType === "letter") || (q.numSize && (p.sizeType === "shoe" || p.sizeType === "waist"))) bits.push(`in stock in size ${v.size}`);
  if (q.light && typeof p.specs.weightG === "number") bits.push(`weighs just ${formatSpec("weightG", p.specs.weightG)}`);
  if (q.kids && p.ageRange) bits.push(`made for ages ${p.ageRange.replace(/\s*years?/, "")}`);
  const uc = q.uses.find((u) => matchesUse(p, u));
  if (uc && bits.length < 2) bits.push(`made for ${USE_PHRASE[uc]}`);
  if (q.colors.length && colorMatches(v.color, q.colors)) bits.push(`comes in ${v.color}`);
  if (q.cheapest && bits.length < 2) bits.push("one of our most affordable picks");
  if (q.gift && bits.length < 2) bits.push(`rated ${p.rating.toFixed(1)}★ by ${p.reviewCount} customers`);
  if (bits.length === 1) {
    const extra = keyFact(p, bits[0]);
    if (extra) bits.push(extra);
  }
  if (!bits.length) {
    const h = highlightFor(p);
    const tag = p.tagline.replace(/\.$/, "");
    bits.push(h && !tag.toLowerCase().includes(h.toLowerCase().split(" ")[0]) ? `${h.toLowerCase()} — ${tag.charAt(0).toLowerCase()}${tag.slice(1)}` : `${tag.charAt(0).toLowerCase()}${tag.slice(1)}`);
  }
  const size = p.sizeType && v.size !== "One size" && !["letter", "shoe", "waist"].includes(p.sizeType) ? `${v.size} for ${shortMoney(v.priceCents)}` : shortMoney(v.priceCents);
  return `${cap([...new Set(bits)].slice(0, 3).join(", "))} — ${size}.`;
}

/** One telling fact about a product, used to round out a short reason. */
function keyFact(p: CatalogProduct, already: string): string | null {
  const s = p.specs;
  const facts: string[] = [];
  if (typeof s.batteryHours === "number") facts.push(`${formatSpec("batteryHours", s.batteryHours)} of battery`);
  if (typeof s.coldHours === "number") facts.push(`keeps drinks cold for ${s.coldHours} hours`);
  if (s.noiseCancelling === true) facts.push("active noise cancelling");
  if (s.waterproof === true) facts.push("fully waterproof");
  if (typeof s.fitsLaptopIn === "number") facts.push(`fits laptops up to ${s.fitsLaptopIn} inch`);
  if (typeof s.screenIn === "number") facts.push(`${s.screenIn}-inch screen`);
  if (s.nonStick === true) facts.push("non-stick");
  if (s.dishwasherSafe === true && p.category === "home") facts.push("dishwasher safe");
  if (typeof s.capacityL === "number" && p.category === "home") facts.push(`${formatSpec("capacityL", s.capacityL)} capacity`);
  if (typeof s.pieces === "number" && p.category === "kids") facts.push(`${s.pieces} pieces`);
  if (s.vegan === true) facts.push("vegan");
  if (typeof s.material === "string" && p.category === "clothing") facts.push(s.material.split(",")[0].toLowerCase());
  return facts.find((f) => !already.toLowerCase().includes(f.split(" ")[0].toLowerCase())) ?? null;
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

function kindLabel(q: Query) {
  const labels = [...new Set(q.kinds.map((k) => KINDS[k]?.label).filter(Boolean))] as string[];
  if (q.kinds.length === 3 && q.kinds.includes("running-shoes") && q.kinds.includes("sneakers")) return "shoes";
  if (q.kinds.includes("headphones") && q.kinds.includes("headset")) return "headphones";
  return labels.slice(0, 2).join(" and ");
}

function describeQuery(q: Query, withKind = true) {
  let s = "";
  const kind = kindLabel(q);
  const needs = q.need.map((n) => NEED_PHRASE[n]).filter(Boolean);
  if (withKind && kind) s += ` in ${needs.length ? `${needs.slice(0, 2).join(", ")} ` : ""}${kind}`;
  else if (withKind && q.category) s += ` in ${CATEGORY_SHORT[q.category].toLowerCase()}`;
  const parts: string[] = [];
  if (q.kids) parts.push(q.recipient === "a toddler" || q.recipient === "a baby" ? q.recipient : q.age !== undefined ? (q.age < 2 ? "a baby" : `a ${q.age} year old`) : "kids");
  else if (q.recipient) parts.push(q.recipient === "dad" ? "your dad" : q.recipient === "mom" ? "your mom" : q.recipient);
  const uc = q.uses.map((u) => USE_PHRASE[u]).filter(Boolean);
  if (q.occasion && OCCASION_PHRASE[q.occasion] && !parts.length && !uc.length) parts.push(OCCASION_PHRASE[q.occasion]);
  if (q.gift && !parts.length && !uc.length) parts.push("a gift");
  if (parts.length) s += ` for ${parts.join(", ")}`;
  if (uc.length) s += parts.length ? ` — great for ${list(uc.slice(0, 2))}` : ` for ${list(uc.slice(0, 2))}`;
  const min = q.minSpec ?? {};
  if (min.coldHours) s += min.coldHours >= 24 ? " that keep drinks cold all day" : " that keep drinks cold";
  if (min.batteryHours) s += ` with ${formatSpec("batteryHours", min.batteryHours)}+ of battery`;
  if (min.spf) s += ` with SPF ${min.spf}+`;
  if (q.inches && q.kinds.includes("laptop-bag")) s += ` that fit a ${q.inches}-inch laptop`;
  if (q.colors.length) s += ` in ${list(q.colors)}`;
  if (q.sizeLetter) s += ` in size ${q.sizeLetter}`;
  else if (q.numSize) s += ` in size ${q.numSize}`;
  if (q.maxCents && q.minCents) s += ` between ${shortMoney(q.minCents)} and ${shortMoney(q.maxCents)}`;
  else if (q.maxCents) s += ` under ${shortMoney(q.maxCents)}`;
  else if (q.minCents) s += ` over ${shortMoney(q.minCents)}`;
  return s;
}

const DEFAULT_CHIPS = ["Noise-cancelling headphones under $100", "Gift for my dad under $50", "Something for a 6 year old", "Shipping & returns"];

function otherColorChip(p: CatalogProduct, current: CatalogVariant) {
  const fam = Object.keys(COLOR_FAMILIES).find((f) => p.variants.some((v) => v.stock > 0 && v.color && colorMatches(v.color, [f]) && !colorMatches(current.color, [f])));
  return fam ? `In ${fam}?` : null;
}

function recommend(catalog: CatalogProduct[], q: Query, ctx: ShopperContext, intent: Intent, lead?: string, boostIds: number[] = []): ShopperReply {
  const picks = topPicks(rankProducts(catalog, q, boostIds), q);
  if (!picks.length) return noMatch(catalog, q, ctx);
  const cards = picks.map(({ p, v }) => toCard(p, v, q));
  const top = picks[0];
  const intro = lead ?? `Here ${picks.length === 1 ? "is my top pick" : `are my top ${picks.length} picks`}${describeQuery(q)}.`;
  const why = reasonFor(top.p, top.v, q).replace(/ — .*$/, "");
  const lowerFirst = /^[A-Z][a-z]/.test(why) ? why.charAt(0).toLowerCase() + why.slice(1) : why;
  const reply = `${intro} My favourite is the ${top.p.name}: ${lowerFirst}.`;
  const chips: string[] = [];
  if (picks.length > 1) chips.push("Compare these");
  chips.push("Show cheaper options");
  const sized = picks.some((x) => ["ml", "L", "GB", "diameter", "bed", "lb", "toy", "in"].includes(x.p.sizeType) && x.p.variants.some((v) => v.stock > 0 && (v.sizeValue ?? 0) > (x.v.sizeValue ?? 0)));
  if (sized) chips.push("Something bigger");
  const colorChip = otherColorChip(top.p, top.v);
  if (colorChip && chips.length < 3) chips.push(colorChip);
  chips.push(q.gift ? "Shipping & returns" : "Gift ideas under $50");
  return {
    reply,
    cards,
    chips: chips.slice(0, 4),
    intent,
    answered: true,
    context: { ...ctx, lastProductIds: cards.map((c) => c.productId), lastQuery: q, pendingOrderNumber: undefined },
  };
}

/** Explains which single requirement rules everything out, when that helps. */
function blocker(catalog: CatalogProduct[], q: Query): string {
  const tries: [string, Partial<Query>][] = [
    ["size", { sizeLetter: undefined, numSize: undefined }],
    ["colour", { colors: [] }],
    ["age", { age: undefined }],
  ];
  for (const [what, patch] of tries) {
    const has = what === "size" ? q.sizeLetter || q.numSize : what === "colour" ? q.colors.length : q.age !== undefined;
    if (has && rankProducts(catalog, { ...q, ...patch }).length) {
      return what === "size" ? ` Nothing is in stock in size ${q.sizeLetter ?? q.numSize} right now, but other sizes are.` : what === "colour" ? " It isn't available in that colour right now, but other colours are." : "";
    }
  }
  return "";
}

function noMatch(catalog: CatalogProduct[], q: Query, ctx: ShopperContext): ShopperReply {
  const chips: string[] = [];
  let hint = blocker(catalog, q);
  if (!hint && (q.maxCents || q.minCents)) {
    const relaxed = rankProducts(catalog, { ...q, maxCents: undefined, minCents: undefined });
    if (relaxed.length) {
      const prices = relaxed.map((r) => r.v.priceCents);
      const cheapest = Math.min(...prices);
      if (q.maxCents && cheapest > q.maxCents) {
        const step = cheapest >= 20000 ? 5000 : cheapest >= 5000 ? 1000 : 500;
        const nextBudget = Math.ceil(cheapest / step) * step;
        hint = ` The closest match starts at ${shortMoney(cheapest)}.`;
        chips.push(`Show options under $${nextBudget / 100}`);
      }
    }
  }
  if (!hint && q.kinds.length) {
    const any = catalog.filter((p) => q.kinds.includes(p.kind));
    if (any.length && !any.some((p) => p.variants.some((v) => v.stock > 0))) hint = ` Our ${kindLabel(q)} are out of stock right now.`;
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
  const listed = products.slice(0, 3);
  const rows = compareProducts(listed);
  const names = listed.map((p) => p.shortName);
  const wins: string[][] = listed.map(() => []);
  const say: Record<string, string> = { price: "costs less", value: "is better value per litre", rating: "is rated higher" };
  for (const r of rows) {
    const phrase = say[r.key] ?? SPECS[r.key]?.win;
    if (r.best === null || !phrase) continue;
    const shown = r.key === "rating" ? `${listed[r.best].rating.toFixed(1)}★` : r.values[r.best];
    wins[r.best].push(/^(Yes|No)$/.test(shown) ? phrase : `${phrase} (${shown})`);
  }
  const parts = listed.map((p, i) => (wins[i].length ? `the ${p.shortName} ${list(wins[i].slice(0, 3))}` : null)).filter(Boolean) as string[];
  const summary = parts.length ? `${cap(parts.join("; "))}.` : "They're very evenly matched.";
  const cards: ProductCard[] = [];
  const oos: string[] = [];
  const q = emptyQuery();
  for (const p of listed) {
    const v = pickVariant(p, q);
    if (v) cards.push(toCard(p, v, q));
    else oos.push(p.name);
  }
  const oosNote = oos.length ? ` Note: the ${list(oos)} ${oos.length > 1 ? "are" : "is"} out of stock right now.` : "";
  const sameCategory = listed.every((p) => p.category === listed[0].category);
  const crossNote = sameCategory ? "" : " They're different kinds of product, so I've compared what they have in common.";
  const use = listed[0].tags.find((t) => USE_PHRASE[t]);
  return {
    reply: `Here's how the ${list(names)} compare: ${summary}${oosNote}${crossNote}`,
    cards,
    chips: [use ? `Which is best for ${USE_PHRASE[use]}?` : "Which is the best value?", "Show cheaper options", "Open full comparison"],
    compare: { products: listed.map((p) => ({ name: p.name, slug: p.slug })), rows },
    intent: "compare",
    answered: true,
    context: { ...ctx, lastProductIds: listed.map((p) => p.id), lastQuery: { ...emptyQuery(), kinds: [...new Set(listed.map((p) => p.kind))] }, pendingOrderNumber: undefined },
  };
}

// ---------------------------------------------------------------- product questions

/** Closely related kinds, used when a product and its own kind are sold out. */
const KIND_FAMILY: Record<string, string[]> = {
  headphones: ["headset", "earbuds"],
  headset: ["headphones"],
  earbuds: ["headphones"],
  "running-shoes": ["sneakers"],
  sneakers: ["running-shoes"],
  "water-bottle": ["tumbler"],
  tumbler: ["water-bottle"],
  laptop: ["tablet"],
  tablet: ["laptop"],
  smartwatch: ["fitness-tracker"],
  "fitness-tracker": ["smartwatch"],
  hoodie: ["sweater"],
  sweater: ["hoodie"],
  "frying-pan": ["cookware-set"],
  "kids-bottle": [],
};

function similarQuery(p: CatalogProduct): Query {
  return { ...emptyQuery(), kinds: [p.kind], kids: p.category === "kids" || undefined };
}

function productReply(p: CatalogProduct, text: string, catalog: CatalogProduct[], ctx: ShopperContext): ShopperReply {
  const t = norm(text);
  const q = parseQuery(t, similarQuery(p));
  const inStock = p.variants.filter((v) => v.stock > 0);
  const facts: string[] = [];
  const name = p.shortName;

  if (!inStock.length) {
    // Never offer an out-of-stock product; suggest the closest in-stock alternative.
    let alt = rankProducts(catalog, { ...similarQuery(p), excludeIds: [p.id] }).slice(0, 2);
    if (!alt.length && KIND_FAMILY[p.kind]) alt = rankProducts(catalog, { ...emptyQuery(), kinds: KIND_FAMILY[p.kind], excludeIds: [p.id] }).slice(0, 2);
    return {
      reply: `Sorry, the ${p.name} is out of stock right now.${alt.length ? ` A similar option you can order today is the ${alt[0].p.name}.` : " I don't have anything similar in stock at the moment, but it should be back soon."}`,
      cards: alt.map(({ p: ap, v }) => toCard(ap, v, emptyQuery())),
      chips: ["Show cheaper options", ...DEFAULT_CHIPS.slice(0, 2)],
      intent: "product",
      answered: true,
      context: { ...ctx, lastProductIds: alt.map((a) => a.p.id), lastQuery: similarQuery(p), pendingOrderNumber: undefined },
    };
  }

  // Spec questions: "is it waterproof?", "how long does the battery last?"
  for (const [key, def] of Object.entries(SPECS)) {
    if (!def.ask || !def.ask.test(t)) continue;
    const val = p.specs[key];
    if (val === undefined) {
      if (def.type === "bool" && ["waterproof", "noiseCancelling", "dishwasherSafe", "nonStick", "leakProof", "vegan", "fragranceFree", "wireless"].includes(key) && new RegExp(def.ask.source).test(t)) {
        if (key === "waterproof" && p.specs.waterResistance) facts.push(`It isn't fully waterproof, but it is ${String(p.specs.waterResistance).toLowerCase()}.`);
        else facts.push(`The ${name} isn't listed as ${def.label.toLowerCase()}.`);
      }
      continue;
    }
    if (def.type === "bool") facts.push(val ? `Yes, the ${name} is ${def.label.toLowerCase()}.` : key === "dishwasherSafe" ? `The ${name} is hand wash only.` : `No, the ${name} isn't ${def.label.toLowerCase()}.`);
    else facts.push(`${def.label}: ${formatSpec(key, val)}.`);
  }
  if (/\b(sizes?|fit|what sizes|come in)\b/.test(t) || q.sizeLetter || q.numSize) {
    const sizes = [...new Set(p.variants.map((v) => v.size))];
    if (q.sizeLetter || q.numSize) {
      const want = String(q.sizeLetter ?? q.numSize);
      const v = p.variants.find((x) => x.size === want);
      facts.push(!v ? `It doesn't come in size ${want}; sizes are ${sizes.join(", ")}.` : p.variants.some((x) => x.size === want && x.stock > 0) ? `Yes, size ${want} is in stock.` : `Size ${want} is sold out right now; in-stock sizes are ${[...new Set(inStock.map((x) => x.size))].join(", ")}.`);
    } else if (sizes.length > 1 || sizes[0] !== "One size") facts.push(`It comes in ${sizes.join(", ")}.`);
    else facts.push("It comes in one size.");
  }
  if (/colou?rs?/.test(t) || q.colors.length) {
    const cols = [...new Set(inStock.map((v) => v.color).filter(Boolean))];
    if (q.colors.length) facts.push(inStock.some((v) => colorMatches(v.color, q.colors)) ? `Yes, it's in stock in ${inStock.find((v) => colorMatches(v.color, q.colors))!.color}.` : `Not in that colour, sorry. In-stock colours: ${cols.join(", ") || "one standard finish"}.`);
    else facts.push(cols.length ? `In-stock colours: ${cols.join(", ")}.` : "It comes in one standard finish.");
  }
  if (/\b(age|old|kids?|child)\b/.test(t) && p.ageRange) facts.push(`It's designed for ages ${p.ageRange}.`);
  if (/\b(price|cost)\b|\$/.test(t) || (/\bhow much\b/.test(t) && !facts.length)) {
    const prices = p.variants.map((v) => v.priceCents);
    const lo = Math.min(...prices);
    const hi = Math.max(...prices);
    facts.push(lo === hi ? `It's ${shortMoney(lo)}.` : `It's ${shortMoney(lo)} to ${shortMoney(hi)} depending on size.`);
  }
  if (/\b(stock|available|availability)\b/.test(t) && !facts.length) facts.push(`It's in stock (${inStock.length} option${inStock.length > 1 ? "s" : ""} available).`);

  const v = pickVariant(p, { ...q, maxCents: undefined, minCents: undefined, kinds: [], need: [], minSpec: undefined, category: undefined, kids: undefined, age: undefined, audience: undefined, uses: [] }) ?? inStock[0];
  const keySpecs = Object.entries(p.specs)
    .filter(([k, val]) => SPECS[k] && SPECS[k].type !== "text" && val !== false)
    .slice(0, 3)
    .map(([k, val]) => (SPECS[k].type === "bool" ? SPECS[k].label.toLowerCase() : `${SPECS[k].label.toLowerCase()} ${formatSpec(k, val)}`));
  const summary = [...new Set(facts)].length ? [...new Set(facts)].join(" ") : `${p.tagline}${keySpecs.length ? ` Highlights: ${list(keySpecs)}.` : ""}`;
  return {
    reply: summary,
    cards: [toCard(p, v, { ...emptyQuery(), colors: q.colors })],
    chips: [`Compare the ${name} with similar`, "Show cheaper options", p.variants.length > 1 && !["letter", "shoe", "waist", ""].includes(p.sizeType) ? "Something bigger" : "Gift ideas under $50"],
    intent: "product",
    answered: true,
    context: { ...ctx, lastProductIds: [p.id], lastQuery: similarQuery(p), pendingOrderNumber: undefined },
  };
}

// ---------------------------------------------------------------- orders & policies

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PREFIX = STORE.orderPrefix;

function findOrderNumber(t: string) {
  const m = t.match(new RegExp(`\\b${PREFIX.toLowerCase()}[\\s-]?#?(\\d{3,7})\\b`, "i")) ?? t.match(/\border\s*(?:number|no\.?|num|#)?\s*(?:is\s*)?#?\s*(\d{4,7})\b/i) ?? t.match(/#\s?(\d{4,7})\b/);
  return m ? `${PREFIX}-${m[1]}` : null;
}

function statusLine(o: OrderSummary) {
  const d = (x: Date) => x.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  switch (o.status) {
    case "Paid":
    case "Pending":
      return `we've received it (placed ${d(o.createdAt)}) and it's being prepared for packing.`;
    case "Packed":
      return "it's packed and will be handed to the courier within one business day.";
    case "Shipped":
      return `it shipped on ${d(o.updatedAt)} and usually arrives 3–5 business days after shipping.`;
    case "Delivered":
      return `it was delivered on ${d(o.updatedAt)}. Enjoy!`;
    case "Cancelled":
      return `it was cancelled. If you didn't expect this, please contact ${STORE.email}.`;
    default:
      return `its status is ${o.status}.`;
  }
}

async function orderReply(text: string, ctx: ShopperContext, deps: EngineDeps): Promise<ShopperReply> {
  const number = findOrderNumber(text) ?? ctx.pendingOrderNumber ?? null;
  const email = text.match(EMAIL_RE)?.[0]?.toLowerCase() ?? ctx.email ?? null;
  const base = { cards: [], intent: "order" as const, answered: true };
  if (!number) {
    return { ...base, reply: `I can check that for you. What's your order number (it looks like ${PREFIX}-1042) and the email you used at checkout?`, chips: [], context: { ...ctx, email: email ?? undefined } };
  }
  if (!email) {
    return { ...base, reply: `Thanks! To keep your details private, what email address did you use for order ${number}?`, chips: [], context: { ...ctx, pendingOrderNumber: number } };
  }
  const order = deps.lookupOrder ? await deps.lookupOrder(number, email) : null;
  if (!order) {
    return {
      ...base,
      reply: `I couldn't find order ${number} with that email address. Please check both and try again, or email ${STORE.email}.`,
      chips: ["Shipping & returns"],
      context: { ...ctx, pendingOrderNumber: undefined, email },
    };
  }
  return {
    ...base,
    reply: `Order ${order.number} is ${order.status.toLowerCase()}: ${statusLine(order)}`,
    order,
    chips: ["What's your returns policy?", "Gift ideas under $50"],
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

const POLICY_CHIP: Record<string, string> = { shipping: "How long is shipping?", returns: "What's your returns policy?", warranty: "Is there a warranty?", sizing: "How do your sizes fit?" };

// ---------------------------------------------------------------- main

const ORDER_RE = /\b(where('?s| is) my (order|package|parcel)|track(ing)?( my)? (order|package)|order status|status of my order|my order|has my order|when will my order|did my order)\b/;

export async function respond(message: string, rawContext: unknown, catalog: CatalogProduct[], deps: EngineDeps = {}): Promise<ShopperReply> {
  const ctx = contextSchema.safeParse(rawContext ?? {}).data ?? contextSchema.parse({});
  const t = norm(message).slice(0, 500);
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const lastProducts = ctx.lastProductIds.map((id) => byId.get(id)).filter((p): p is CatalogProduct => !!p);

  if (!t) return { reply: `Ask me anything about the products at ${STORE.name}.`, cards: [], chips: DEFAULT_CHIPS, intent: "greeting", answered: true, context: ctx };

  if (/^(hi|hello|hey|hiya|yo|howdy|good (morning|afternoon|evening))\b[\s!.,]*$|^(what can you do|help|how does this work)\??$/.test(t)) {
    return {
      reply: `Hi! I'm the ${STORE.short} AI shopper. Tell me what you need in your own words — what it's for, who it's for, your budget, a size or colour — and I'll pick the best match from what's in stock, across clothing, electronics, home, beauty, sports and toys. I can also compare products and check an order.`,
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
  const aboutWrapping = /\b(gift ?wrap|wrapping|engrav|gift message|personali[sz])/.test(t);
  if (findOrderNumber(t) || (ORDER_RE.test(t) && !aboutWrapping) || (ctx.pendingOrderNumber && EMAIL_RE.test(t))) {
    return orderReply(message, ctx, deps);
  }

  const prevQuery = ctx.lastQuery;
  const q = parseQuery(t, prevQuery ?? (lastProducts.length ? { ...emptyQuery(), kinds: [...new Set(lastProducts.map((p) => p.kind))] } : undefined));
  const mentions = findMentions(t, catalog);
  const wantsCompare = /\b(compare|comparison|vs\.?|versus|difference|differences|better|which (one|is)|or the)\b/.test(t);

  if (mentions.length >= 2 && (wantsCompare || mentions.length <= 3)) return compareReply(mentions, ctx);
  if (wantsCompare && /\b(these|them|those|both|all three|the two|the first two)\b/.test(t) && lastProducts.length >= 2) {
    return compareReply(lastProducts, ctx);
  }
  const similarTo = mentions.length === 1 && /\bcompare\b.*\bsimilar\b/.test(t) ? mentions[0] : wantsCompare && /\b(these|them|those|it|this)\b/.test(t) && lastProducts.length === 1 ? lastProducts[0] : null;
  if (similarTo) {
    let similar = rankProducts(catalog, { ...similarQuery(similarTo), excludeIds: [similarTo.id] }).slice(0, 2);
    if (!similar.length) similar = rankProducts(catalog, { ...emptyQuery(), category: similarTo.category as CategoryKey, kids: similarTo.category === "kids" || undefined, uses: similarTo.tags.filter((x) => USE_PHRASE[x]).slice(0, 1), excludeIds: [similarTo.id] }).slice(0, 2);
    if (similar.length) return compareReply([similarTo, ...similar.map((s) => s.p)], ctx);
  }

  const recommendWords = /\b(need|needs|looking for|recommend|suggest|something|anything|any|best|want|show me|find|options?|ideas?|get)\b/.test(t);
  if (mentions.length === 1 && !(recommendWords && strongSignals(q) && !q.kinds.includes(mentions[0].kind)) && !/\b(cheaper|bigger|larger|smaller|like the|similar to|instead of|other than)\b/.test(t)) {
    return productReply(mentions[0], t, catalog, ctx);
  }

  if (!mentions.length && lastProducts.length === 1 && !q.kinds.length && !q.category && /\b(it|this|that one|this one)\b/.test(t) && /\?$|^(is|does|do|can|will|how|what|which)\b/.test(t) && !/\b(cheaper|bigger|larger|smaller|other|else|similar)\b/.test(t)) {
    return productReply(lastProducts[0], t, catalog, ctx);
  }

  const policy = policyMatch(t);
  const strongPolicy = policy && policy.id !== "care" && policy.id !== "sizing";
  if (policy && ((strongPolicy && !q.uses.length && !q.kids && !q.kinds.length) || !hasSignals(q))) {
    return {
      reply: policy.text,
      cards: [],
      chips: Object.keys(POLICY_CHIP).filter((id) => id !== policy.id).slice(0, 3).map((id) => POLICY_CHIP[id]),
      intent: "policy",
      answered: true,
      context: ctx,
    };
  }

  // Things we don't stock: say so plainly instead of guessing.
  if (!q.kinds.length && !mentions.length) {
    const missing = t.match(NOT_SOLD);
    if (missing) {
      return {
        reply: `Sorry, we don't sell ${missing[0]} at ${STORE.name}. We carry ${list(CATEGORY_KEYS.map((c) => CATEGORY_LABELS[c].toLowerCase()))}. Tell me what it's for and I'll suggest the closest thing we have.`,
        cards: [],
        chips: DEFAULT_CHIPS.slice(0, 3),
        intent: "unknown",
        answered: false,
        context: { ...ctx, lastProductIds: [], lastQuery: undefined },
      };
    }
  }

  // "Which is best for hiking?" right after a comparison: choose among those.
  if (/\bwhich\b/.test(t) && lastProducts.length >= 2 && mentions.length === 0) {
    const among = rankProducts(lastProducts, { ...q, kinds: [], category: undefined });
    const best = hasSignals(q) ? among : [...lastProducts].map((p) => ({ p, v: pickVariant(p, emptyQuery()) })).filter((x) => x.v).sort((a, b) => (b.p.rating * 10 - b.v!.priceCents / 1000) - (a.p.rating * 10 - a.v!.priceCents / 1000));
    if (best.length) return recommend(lastProducts, { ...q, kinds: [], category: undefined }, ctx, "followup", `Of those, I'd pick the ${best[0].p.name}.`, [best[0].p.id]);
  }

  // Follow-ups that build on the previous answer.
  const anchor = mentions.length === 1 ? [mentions[0]] : lastProducts;
  const startsFresh = q.kinds.length > 0 && !(prevQuery?.kinds ?? []).some((k) => q.kinds.includes(k));
  if ((prevQuery || anchor.length) && !startsFresh) {
    const base: Query = { ...(prevQuery ?? (anchor.length ? { ...emptyQuery(), kinds: [...new Set(anchor.map((p) => p.kind))] } : emptyQuery())), excludeIds: [] };
    const shownPrices = anchor.map((p) => Math.min(...p.variants.filter((v) => v.stock > 0).map((v) => v.priceCents).concat(Infinity)));
    if (/\b(cheaper|less expensive|lower price|more affordable|too expensive|too pricey|budget option)\b/.test(t) && anchor.length) {
      const ceiling = Math.min(...shownPrices) - 1;
      const next: Query = { ...base, ...mergeNew(q), maxCents: Math.min(ceiling, q.maxCents ?? Infinity), cheapest: undefined };
      if (!Number.isFinite(next.maxCents!) || rankProducts(catalog, next).length === 0) {
        return { ...recommend(catalog, base, ctx, "followup", "That's already the most affordable match I have for this."), intent: "followup" };
      }
      const ranked = rankProducts(catalog, next);
      const lostUse = next.uses.length && !next.uses.some((u) => matchesUse(ranked[0].p, u));
      const lead = lostUse
        ? `Nothing cheaper is made specifically for ${list(next.uses.map((u) => USE_PHRASE[u]))}, but here ${ranked.length > 1 ? "are good options" : "is a good option"} under ${shortMoney(Math.min(...shownPrices))}.`
        : `Here are cheaper options, all under ${shortMoney(Math.min(...shownPrices))}.`;
      return recommend(catalog, next, ctx, "followup", lead);
    }
    if (/\b(bigger|larger|more capacity|holds more|biggest|largest|size up|more storage)\b/.test(t) && anchor.length) {
      const typed = anchor.filter((p) => p.sizeType && p.variants.some((v) => v.sizeValue != null));
      if (!typed.length) return { ...recommend(catalog, { ...base, excludeIds: [] }, ctx, "followup", "Those come in a single size, so here they are again."), intent: "followup" };
      const sizeType = typed[0].sizeType;
      const shown = ctx.lastProductIds.length ? typed.filter((p) => p.sizeType === sizeType) : typed;
      const maxShown = Math.max(...shown.map((p) => Math.max(...p.variants.filter((v) => v.stock > 0).map((v) => v.sizeValue ?? 0), 0)));
      const prevPicked = Math.max(...shown.map((p) => pickVariant(p, base)?.sizeValue ?? 0));
      const floor = Math.max(prevPicked, Math.min(maxShown, prevPicked)) || maxShown;
      const next: Query = { ...base, ...mergeNew(q), targetMl: undefined, maxMl: undefined, minMl: undefined, big: undefined, sizeLetter: undefined, numSize: undefined, sizeType, minSizeValue: floor + 0.001, maxSizeValue: undefined };
      if (rankProducts(catalog, next).length === 0) {
        const biggest = shown.flatMap((p) => p.variants).find((v) => v.sizeValue === maxShown);
        return { ...recommend(catalog, { ...base, sizeType, minSizeValue: maxShown, maxSizeValue: undefined }, ctx, "followup", `${biggest?.size ?? "That"} is the biggest size I have for this${base.maxCents ? " within your budget" : ""}.`), intent: "followup" };
      }
      return recommend(catalog, next, ctx, "followup", "Here are bigger options.");
    }
    if (/\b(smaller|more compact|less capacity|smallest|size down)\b/.test(t) && anchor.length) {
      const typed = anchor.filter((p) => p.sizeType && p.variants.some((v) => v.sizeValue != null));
      if (typed.length) {
        const sizeType = typed[0].sizeType;
        const prevPicked = Math.min(...typed.map((p) => pickVariant(p, base)?.sizeValue ?? Infinity));
        const next: Query = { ...base, ...mergeNew(q), targetMl: undefined, big: undefined, sizeLetter: undefined, numSize: undefined, sizeType, maxSizeValue: prevPicked - 0.001, minSizeValue: undefined };
        if (rankProducts(catalog, next).length) return recommend(catalog, next, ctx, "followup", "Here are smaller options.");
        return { ...recommend(catalog, base, ctx, "followup", "That's already the smallest size I have for this."), intent: "followup" };
      }
    }
    if (/\b(other options|something else|more options|show more|anything else|others|alternatives?|different ones?)\b/.test(t) && prevQuery) {
      return recommend(catalog, { ...base, excludeIds: ctx.lastProductIds }, ctx, "followup", "Here are a few other options.");
    }
    if (/\blighter\b/.test(t) && !/\blighter (blue|green|pink|grey|gray|colou?r)\b/.test(t) && anchor.length) {
      const weights = anchor.map((p) => p.specs.weightG).filter((w): w is number => typeof w === "number");
      if (weights.length) {
        const minW = Math.min(...weights);
        const heavier = catalog.filter((p) => typeof p.specs.weightG !== "number" || p.specs.weightG >= minW).map((p) => p.id);
        return recommend(catalog, { ...base, light: true, excludeIds: heavier.slice(0, 80) }, ctx, "followup", "Here are lighter options.");
      }
    }
    // Short refinements such as "in black?", "size 10?", "what about waterproof" or "under $30".
    const words = t.split(" ").length;
    const refinement = /^(and|also|what about|how about|only|must|in|any|does it come|do you have|with|but|make it|under|below|preferably|size|for)\b/.test(t);
    if (prevQuery && hasSignals(q) && words <= 9 && !q.kinds.length && !q.category && (refinement || !strongSignals(q) || (q.maxCents && !q.uses.length && !q.gift && !q.kids))) {
      return recommend(catalog, { ...base, ...mergeNew(q) }, ctx, "followup");
    }
  }

  if (hasSignals(q) || recommendWords) {
    if (!hasSignals(q)) {
      return recommend(catalog, { ...q, gift: true }, ctx, "recommend", "Here are some of our most-loved products right now. Tell me what it's for, who it's for and your budget, and I'll narrow it down.");
    }
    return recommend(catalog, q, ctx, "recommend", undefined, mentions.map((m) => m.id));
  }

  return {
    reply: `Sorry, I couldn't find that in our store. I can help you choose clothing, electronics, home and kitchen goods, beauty products, sports gear or toys, compare products, or check an order. Try telling me what it's for and your budget.`,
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
    if (k === "words") continue;
    (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

export { isCategory };
