import { beforeAll, describe, expect, it } from "vitest";
import { loadCatalog } from "@/lib/catalog";
import { lookupOrder } from "@/lib/orders";
import { parseBudget, parseCapacity, parseQuery, parseSize, respond, type CatalogProduct, type EngineDeps, type ShopperReply } from "@/lib/shopper/engine";
import { wordingIsSafe } from "@/lib/shopper/llm";

let catalog: CatalogProduct[];
const byId = (id: number) => catalog.find((p) => p.id === id)!;
const bySlug = (slug: string) => catalog.find((p) => p.slug === slug)!;
const variant = (variantId: number) => catalog.flatMap((p) => p.variants).find((v) => v.id === variantId)!;
const products = (r: ShopperReply) => r.cards.map((c) => byId(c.productId));
const deps: EngineDeps = {
  lookupOrder: async (n, e) => {
    const o = await lookupOrder(n, e);
    return o && { number: o.number, status: o.status, createdAt: o.createdAt, updatedAt: o.updatedAt, totalCents: o.totalCents, itemCount: o.items.length, items: o.items.map((i) => i.name) };
  },
};

/** Every card is buyable today and within the budget written in the question. */
function expectBuyable(r: ShopperReply, ask: string) {
  const budget = parseBudget(ask).maxCents ?? Infinity;
  for (const c of r.cards) {
    expect(variant(c.variantId).stock, `${ask} -> ${c.name}`).toBeGreaterThan(0);
    expect(c.priceCents, `${ask} -> ${c.name}`).toBeLessThanOrEqual(budget);
  }
}

beforeAll(async () => {
  catalog = await loadCatalog();
});

describe("understanding requests", () => {
  it("reads budgets written in different ways", () => {
    expect(parseBudget("something under $35")).toEqual({ maxCents: 3500 });
    expect(parseBudget("below 40 dollars please")).toEqual({ maxCents: 4000 });
    expect(parseBudget("max $25")).toEqual({ maxCents: 2500 });
    expect(parseBudget("between $20 and $30")).toEqual({ minCents: 2000, maxCents: 3000 });
    expect(parseBudget("a laptop under $1,000")).toEqual({ maxCents: 100000 });
    expect(parseBudget("a bag that fits 15 inch")).toEqual({});
    expect(parseBudget("a bottle for my 6 year old")).toEqual({});
  });

  it("reads sizes, capacities and screen sizes", () => {
    expect(parseCapacity("a 1L bottle")).toEqual({ targetMl: 1000 });
    expect(parseCapacity("750 ml please")).toEqual({ targetMl: 750 });
    expect(parseCapacity("24 oz tumbler").targetMl).toBe(710);
    expect(parseSize("hoodie in medium", true).sizeLetter).toBe("M");
    expect(parseSize("size xl", false).sizeLetter).toBe("XL");
    expect(parseSize("running shoes size 9", false).numSize).toBe(9);
    expect(parseSize("laptop bag that fits 15.6 inch", false).inches).toBe(15.6);
    expect(parseSize("tablet with 256GB", false).storageGb).toBe(256);
    expect(parseSize("a medium pan", false).sizeLetter).toBeUndefined();
  });

  it("works out the kind of product, who it's for and what matters", () => {
    const q = parseQuery("A leak-proof, dishwasher safe pink bottle for my 6 year old");
    expect(q.kids).toBe(true);
    expect(q.age).toBe(6);
    expect(q.kinds).toEqual(["kids-bottle"]);
    expect(q.need).toEqual(expect.arrayContaining(["leakProof", "dishwasherSafe"]));
    expect(q.colors).toContain("pink");
    const dad = parseQuery("birthday gift for my dad under $50");
    expect(dad).toMatchObject({ audience: "men", gift: true, occasion: "birthday", maxCents: 5000 });
    expect(parseQuery("noise cancelling headphones").need).toContain("noiseCancelling");
    expect(parseQuery("laptop bag that fits 15 inch").kinds).toEqual(["laptop-bag"]);
    expect(parseQuery("a bottle that keeps water cold all day").minSpec).toEqual({ coldHours: 24 });
    expect(parseQuery("coffee maker").minSpec).toBeUndefined();
    expect(parseQuery("something for my 15 year old").audience).toBe("teen");
  });
});

describe("clothing & shoes", () => {
  it("finds waterproof running shoes and only waterproof ones", async () => {
    const r = await respond("waterproof running shoes", {}, catalog);
    expect(r.intent).toBe("recommend");
    expect(r.cards[0].name).toBe("Strider Waterproof Trail Running Shoes");
    for (const p of products(r)) {
      expect(p.kind).toBe("running-shoes");
      expect(p.specs.waterproof).toBe(true);
    }
  });

  it("respects clothing and shoe sizes, and only offers sizes in stock", async () => {
    const hoodie = await respond("hoodie in medium", {}, catalog);
    expect(hoodie.cards[0].variantLabel).toMatch(/^M ·/);
    const shoes = await respond("running shoes in size 9", {}, catalog);
    expect(shoes.cards.length).toBeGreaterThan(0);
    for (const c of shoes.cards) expect(variant(c.variantId).size).toBe("9");
    expectBuyable(shoes, "running shoes in size 9");
    // The Stormline in XL / Mustard Yellow is sold out in the demo data.
    const sold = catalog.find((p) => p.shortName === "Stormline")!.variants.find((v) => v.size === "XL" && v.color === "Mustard Yellow")!;
    expect(sold.stock).toBe(0);
    const jacket = await respond("rain jacket in xl in yellow", {}, catalog);
    expect(jacket.cards.map((c) => c.variantId)).not.toContain(sold.id);
    const follow = await respond("does it come in large?", (await respond("is the Stormline waterproof?", {}, catalog)).context, catalog);
    expect(follow.reply).toMatch(/size L is in stock/);
  });
});

describe("electronics & gadgets", () => {
  it("recommends noise-cancelling headphones within budget", async () => {
    const ask = "noise cancelling headphones under $100";
    const r = await respond(ask, {}, catalog);
    expect(r.cards.length).toBeGreaterThan(0);
    expect(r.cards[0].name).toBe("Aurora Lite Wireless Headphones");
    for (const p of products(r)) expect(p.specs.noiseCancelling).toBe(true);
    expect(r.cards.map((c) => c.name)).not.toContain("Aurora Pro Noise-Cancelling Headphones");
    expectBuyable(r, ask);
  });

  it("finds a laptop bag that fits a 15-inch laptop", async () => {
    const r = await respond("laptop bag that fits 15 inch", {}, catalog);
    expect(r.cards.length).toBeGreaterThan(0);
    for (const c of r.cards) {
      const p = byId(c.productId);
      expect(p.kind).toBe("laptop-bag");
      const fits = typeof p.specs.fitsLaptopIn === "number" ? p.specs.fitsLaptopIn : variant(c.variantId).sizeValue!;
      expect(fits).toBeGreaterThanOrEqual(15);
    }
  });

  it("says honestly when the budget is too low", async () => {
    const r = await respond("laptop under $300", {}, catalog);
    expect(r.intent).toBe("no_match");
    expect(r.cards).toHaveLength(0);
    expect(r.answered).toBe(false);
    expect(r.reply).toMatch(/starts at \$899/);
    expect(r.chips[0]).toMatch(/under \$900/);
  });

  it("matches battery and waterproof requests", async () => {
    const speaker = await respond("waterproof speaker for the pool", {}, catalog);
    expect(speaker.cards[0].name).toBe("Boombox Go Waterproof Speaker");
    const battery = await respond("earbuds with at least 25 hours of battery", {}, catalog);
    expect(battery.cards.length).toBeGreaterThan(0);
    for (const p of products(battery)) expect(p.specs.batteryHours as number).toBeGreaterThanOrEqual(25);
  });
});

describe("home & kitchen", () => {
  it("finds a non-stick pan that is dishwasher safe, then a bigger one", async () => {
    const r = await respond("non-stick pan dishwasher safe", {}, catalog);
    expect(r.cards.length).toBeGreaterThan(0);
    for (const p of products(r)) {
      expect(p.specs.nonStick).toBe(true);
      expect(p.specs.dishwasherSafe).toBe(true);
    }
    expect(r.cards.map((c) => c.name)).not.toContain("Heritage Cast Iron Skillet");
    const shown = variant(r.cards[0].variantId).sizeValue!;
    const bigger = await respond("bigger", r.context, catalog);
    expect(bigger.cards.length).toBeGreaterThan(0);
    for (const c of bigger.cards) expect(variant(c.variantId).sizeValue!).toBeGreaterThan(shown);
  });

  it("suggests housewarming gifts within budget and named appliances", async () => {
    const ask = "housewarming gift under $60";
    const r = await respond(ask, {}, catalog);
    expect(r.cards.length).toBe(3);
    expectBuyable(r, ask);
    expect(products(r).some((p) => p.tags.includes("housewarming"))).toBe(true);
    const coffee = await respond("coffee maker for the office", {}, catalog);
    expect(products(coffee)[0].kind).toBe("coffee-maker");
  });
});

describe("beauty & personal care", () => {
  it("finds vegan, fragrance-free skincare for sensitive skin", async () => {
    const r = await respond("vegan moisturizer for sensitive skin", {}, catalog);
    expect(r.cards[0].name).toBe("Daily Dew Hydrating Moisturizer");
    for (const p of products(r)) {
      expect(p.specs.vegan).toBe(true);
      expect(p.specs.fragranceFree).toBe(true);
    }
    const spf = await respond("sunscreen spf 50", {}, catalog);
    expect(spf.cards.length).toBeGreaterThan(0);
    for (const p of products(spf)) expect(p.specs.spf as number).toBeGreaterThanOrEqual(50);
  });

  it("chooses fragrances and grooming for the right person", async () => {
    const wife = await respond("perfume for my wife", {}, catalog);
    expect(wife.cards[0].name).toBe("Nocturne Eau de Parfum");
    for (const p of products(wife)) expect(p.tags).not.toContain("men");
    const husband = await respond("beard trimmer for my husband", {}, catalog);
    expect(husband.cards[0].name).toBe("Precision Waterproof Beard Trimmer");
  });
});

describe("sports & outdoors", () => {
  it("finds bottles that keep water cold all day", async () => {
    const r = await respond("a bottle that keeps water cold all day", {}, catalog);
    expect(r.cards.length).toBeGreaterThan(0);
    for (const p of products(r)) {
      expect(p.kind).toBe("water-bottle");
      expect(p.specs.coldHours as number).toBeGreaterThanOrEqual(24);
    }
    expect(r.cards[0].name).toBe("Summit Insulated Water Bottle");
  });

  it("handles 'cheaper', 'bigger' and colour follow-ups", async () => {
    const first = await respond("a bottle for hiking", {}, catalog);
    const firstMin = Math.min(...first.cards.map((c) => c.priceCents));
    const cheaper = await respond("cheaper", first.context, catalog);
    expect(cheaper.intent).toBe("followup");
    expect(cheaper.cards.length).toBeGreaterThan(0);
    for (const c of cheaper.cards) expect(c.priceCents).toBeLessThan(firstMin);

    const small = await respond("a 500ml water bottle for the office", {}, catalog);
    const maxCap = Math.max(...small.cards.map((c) => variant(c.variantId).sizeValue ?? 0));
    const bigger = await respond("something bigger", small.context, catalog);
    expect(bigger.cards.length).toBeGreaterThan(0);
    for (const c of bigger.cards) expect(variant(c.variantId).sizeValue!).toBeGreaterThan(maxCap);
    const black = await respond("in black?", bigger.context, catalog);
    expect(black.cards[0].variantLabel).toMatch(/Black/);
  });

  it("finds camping and yoga gear", async () => {
    const tent = await respond("tent for 2 people", {}, catalog);
    expect(tent.cards[0].name).toBe("Basecamp 2-Person Tent");
    const mat = await respond("yoga mat", {}, catalog);
    expect(products(mat)[0].kind).toBe("yoga-mat");
  });
});

describe("kids & toys", () => {
  it("suggests leak-proof kids bottles that suit the child's age, then in pink", async () => {
    const r = await respond("a leak-proof bottle for my 6 year old", {}, catalog);
    expect(r.cards.length).toBeGreaterThan(0);
    for (const p of products(r)) {
      expect(p.category).toBe("kids");
      expect(p.specs.leakProof).toBe(true);
      const [lo, hi] = p.ageRange!.match(/\d+/g)!.map(Number);
      expect(6).toBeGreaterThanOrEqual(lo);
      expect(6).toBeLessThanOrEqual(hi);
    }
    const pink = await respond("in pink?", r.context, catalog);
    expect(pink.cards[0].variantLabel).toMatch(/Pink/);
    expect(byId(pink.cards[0].productId).category).toBe("kids");
  });

  it("only suggests toys made for the child's age and within budget", async () => {
    const ask = "birthday gift for a 10 year old under $50";
    const r = await respond(ask, {}, catalog);
    expect(r.cards.length).toBeGreaterThan(0);
    expectBuyable(r, ask);
    for (const p of products(r)) {
      expect(p.category).toBe("kids");
      const [lo, hi] = p.ageRange!.match(/\d+/g)!.map(Number);
      expect(10).toBeGreaterThanOrEqual(lo);
      expect(10).toBeLessThanOrEqual(hi);
    }
    const toddler = await respond("toy for a toddler", {}, catalog);
    expect(toddler.cards.length).toBeGreaterThan(0);
    for (const p of products(toddler)) expect(["kids-bottle", "kids-boots", "kids-helmet"]).not.toContain(p.kind);
  });

  it("never offers sold-out kids headphones and says so", async () => {
    const r = await respond("headphones for a 6 year old", {}, catalog);
    expect(r.cards.map((c) => c.name)).not.toContain("Explorer Volume-Safe Kids Headphones");
    expect(r.intent).toBe("no_match");
    expect(r.reply).toMatch(/out of stock/);
    const ask = await respond("tell me about the Explorer Headphones", {}, catalog);
    expect(ask.reply).toMatch(/out of stock/);
    expect(ask.cards.map((c) => c.name)).not.toContain("Explorer Volume-Safe Kids Headphones");
  });
});

describe("across categories", () => {
  it("picks a varied set of gifts for dad within budget", async () => {
    const ask = "gift for my dad under $50";
    const r = await respond(ask, {}, catalog);
    expect(r.cards).toHaveLength(3);
    expectBuyable(r, ask);
    expect(new Set(products(r).map((p) => p.kind)).size).toBe(3);
    for (const p of products(r)) expect(p.tags).not.toContain("women");
  });

  it("matches a use across categories", async () => {
    const r = await respond("something for running", {}, catalog);
    expect(r.cards.length).toBe(3);
    for (const p of products(r)) expect(p.tags).toContain("running");
    expect(new Set(products(r).map((p) => p.category)).size).toBeGreaterThan(1);
  });

  it("starts a fresh search when a new kind of product is asked for mid-conversation", async () => {
    const first = await respond("gift for my dad who likes coffee", {}, catalog);
    const r = await respond("pink tumbler with a straw", first.context, catalog);
    expect(r.cards[0].name).toBe("Drift Straw Tumbler");
    expect(r.cards[0].variantLabel).toMatch(/Pink/);
  });

  it("never recommends out-of-stock or over-budget items", async () => {
    const asks = [
      "kids bottle in green",
      "a toy for a 5 year old, under $20",
      "best 1L bottle under $40 in ocean blue",
      "what's a good gift under $25?",
      "headphones under $100 in green",
      "tablet with 256gb",
      "laptop sleeve 16 inch in sand",
      "rain jacket under $90 in yellow size xl",
      "duvet cover king size in terracotta",
      "remote control car in blue",
      "running shoes size 12 in orange",
      "stocking stuffers",
    ];
    for (const ask of asks) {
      const r = await respond(ask, {}, catalog);
      expectBuyable(r, ask);
      expect(r.cards.map((c) => c.name)).not.toContain("Explorer Volume-Safe Kids Headphones");
    }
    const stocking = await respond("stocking stuffers", {}, catalog);
    for (const c of stocking.cards) expect(c.priceCents).toBeLessThanOrEqual(3000);
  });
});

describe("comparisons", () => {
  it("compares two named products on their own category's specs", async () => {
    const r = await respond("compare the Aurora Pro and the Aurora Lite", {}, catalog);
    expect(r.intent).toBe("compare");
    expect(r.compare!.products.map((p) => p.name)).toEqual(["Aurora Pro Noise-Cancelling Headphones", "Aurora Lite Wireless Headphones"]);
    const row = (k: string) => r.compare!.rows.find((x) => x.key === k)!;
    expect(row("batteryHours").best).toBe(0);
    expect(row("price").best).toBe(1);
    expect(row("weightG").best).toBe(1);
    expect(row("noiseCancelling").best).toBeNull();
    expect(r.compare!.rows.find((x) => x.key === "coldHours")).toBeUndefined();
  });

  it("compares the products it just showed when asked to 'compare these'", async () => {
    const first = await respond("wireless earbuds", {}, catalog);
    expect(first.cards.length).toBeGreaterThanOrEqual(2);
    const r = await respond("compare these", first.context, catalog);
    expect(r.intent).toBe("compare");
    expect(r.compare!.products.map((p) => p.slug)).toEqual(first.cards.map((c) => c.slug));
  });

  it("compares bottles by short name and keeps value per litre", async () => {
    const r = await respond("compare the Summit and the Ridge", {}, catalog);
    expect(r.compare!.products.map((p) => p.slug)).toEqual([bySlug("summit-insulated-water-bottle").slug, bySlug("ridge-lightweight-trail-bottle").slug]);
    expect(r.compare!.rows.find((x) => x.key === "coldHours")!.best).toBe(0);
    expect(r.compare!.rows.find((x) => x.key === "value")).toBeDefined();
  });
});

describe("orders, policies and the unknown", () => {
  it("asks for the email, then only reveals an order when the email matches", async () => {
    const ask = await respond("where is my order FW-1042", {}, catalog, deps);
    expect(ask.reply).toMatch(/email/i);
    expect(ask.order).toBeUndefined();
    const wrong = await respond("someone@else.com", ask.context, catalog, deps);
    expect(wrong.order).toBeUndefined();
    expect(wrong.reply).toMatch(/couldn't find/i);
    const right = await respond("where is my order FW-1042? my email is ALEX@example.com", {}, catalog, deps);
    expect(right.order?.number).toBe("FW-1042");
    expect(right.reply).toContain("FW-1042");
  });

  it("answers policy questions from the store policy", async () => {
    const r = await respond("do you have free shipping over $50?", {}, catalog);
    expect(r.intent).toBe("policy");
    expect(r.reply).toMatch(/Orders over \$50 ship free/);
    const w = await respond("is there a warranty?", {}, catalog);
    expect(w.reply).toMatch(/manufacturing defects/i);
    const wrap = await respond("can you gift wrap my order?", {}, catalog);
    expect(wrap.intent).toBe("policy");
    expect(wrap.reply).toMatch(/gift wrapping/);
  });

  it("flags questions it cannot answer", async () => {
    for (const ask of ["do you sell water filters?", "do you sell drones?"]) {
      const r = await respond(ask, {}, catalog);
      expect(r.answered).toBe(false);
      expect(r.cards).toHaveLength(0);
      expect(r.reply).toMatch(/don't sell/);
    }
  });

  it("rejects AI wording that invents prices or products", async () => {
    const r = await respond("noise cancelling headphones under $100", {}, catalog);
    expect(wordingIsSafe("The Aurora Lite at $89 is a great pick for your commute.", r, catalog)).toBe(true);
    expect(wordingIsSafe("The Aurora Lite is only $19 today!", r, catalog)).toBe(false);
    expect(wordingIsSafe("You might also love the Aurora Pro.", r, catalog)).toBe(false);
    expect(wordingIsSafe("Pair it with a Lumio 14 for $1,049.", r, catalog)).toBe(false);
  });
});
