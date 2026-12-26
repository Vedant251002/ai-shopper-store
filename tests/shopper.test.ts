import { beforeAll, describe, expect, it } from "vitest";
import { loadCatalog } from "@/lib/catalog";
import { lookupOrder } from "@/lib/orders";
import { parseBudget, parseCapacity, parseQuery, respond, type CatalogProduct, type EngineDeps } from "@/lib/shopper/engine";
import { wordingIsSafe } from "@/lib/shopper/llm";

let catalog: CatalogProduct[];
const byId = (id: number) => catalog.find((p) => p.id === id)!;
const variant = (variantId: number) => catalog.flatMap((p) => p.variants).find((v) => v.id === variantId)!;
const deps: EngineDeps = {
  lookupOrder: async (n, e) => {
    const o = await lookupOrder(n, e);
    return o && { number: o.number, status: o.status, createdAt: o.createdAt, updatedAt: o.updatedAt, totalCents: o.totalCents, itemCount: o.items.length, items: o.items.map((i) => i.name) };
  },
};

beforeAll(async () => {
  catalog = await loadCatalog();
});

describe("understanding requests", () => {
  it("reads budgets written in different ways", () => {
    expect(parseBudget("something under $35")).toEqual({ maxCents: 3500 });
    expect(parseBudget("below 40 dollars please")).toEqual({ maxCents: 4000 });
    expect(parseBudget("max $25")).toEqual({ maxCents: 2500 });
    expect(parseBudget("between $20 and $30")).toEqual({ minCents: 2000, maxCents: 3000 });
    expect(parseBudget("a $30 budget")).toEqual({ maxCents: 3000 });
    expect(parseBudget("a bottle for my 6 year old")).toEqual({});
  });

  it("reads capacities and size words", () => {
    expect(parseCapacity("a 1L bottle")).toEqual({ targetCapacity: 1000 });
    expect(parseCapacity("750 ml please")).toEqual({ targetCapacity: 750 });
    expect(parseCapacity("24 oz tumbler").targetCapacity).toBe(710);
    expect(parseCapacity("a big one")).toEqual({ minCapacity: 1000 });
    expect(parseCapacity("keeps cold 24 hours")).toEqual({});
  });

  it("picks up use cases, needs, age and colour", () => {
    const q = parseQuery("A leak-proof, dishwasher safe pink bottle for my 6 year old");
    expect(q.kids).toBe(true);
    expect(q.age).toBe(6);
    expect(q.leakProof).toBe(true);
    expect(q.dishwasher).toBe(true);
    expect(q.colors).toContain("pink");
    expect(parseQuery("keeps water cold all day on a hike").coldAllDay).toBe(true);
    expect(parseQuery("something for hot summer days").hot).toBeUndefined();
    expect(parseQuery("coffee for my commute").useCases).toEqual(expect.arrayContaining(["coffee", "travel"]));
  });
});

describe("recommendations", () => {
  it("finds hiking bottles that stay cold all day within budget", async () => {
    const r = await respond("I need something for hiking that keeps water cold all day, under $35", {}, catalog);
    expect(r.intent).toBe("recommend");
    expect(r.cards.length).toBeGreaterThan(0);
    for (const c of r.cards) {
      const p = byId(c.productId);
      expect(c.priceCents).toBeLessThanOrEqual(3500);
      expect(p.coldHours).toBeGreaterThanOrEqual(24);
      expect(p.useCases).toContain("hiking");
      expect(variant(c.variantId).stock).toBeGreaterThan(0);
    }
    expect(r.cards[0].name).toBe("Summit Insulated Bottle");
  });

  it("suggests leak-proof kids bottles that suit the child's age", async () => {
    const r = await respond("a leak-proof bottle for my 6 year old", {}, catalog);
    expect(r.cards.length).toBeGreaterThan(0);
    for (const c of r.cards) {
      const p = byId(c.productId);
      expect(p.category).toBe("kids");
      expect(p.leakProof).toBe(true);
      const [lo, hi] = p.ageRange!.match(/\d+/g)!.map(Number);
      expect(6).toBeGreaterThanOrEqual(lo);
      expect(6).toBeLessThanOrEqual(hi);
    }
    expect(r.cards.map((c) => c.name)).not.toContain("Cub Toddler Sippy Bottle");
  });

  it("never recommends out-of-stock or over-budget items", async () => {
    const asks = [
      "kids bottle for hiking",
      "a bottle for a little hiker, under $20",
      "best 1L bottle under $40 in ocean blue",
      "gym bottle under $30",
      "what's a good gift under $25?",
      "lightweight bottle for cycling under $22",
      "tumbler under $26",
      "kids bottle in green",
    ];
    for (const ask of asks) {
      const r = await respond(ask, {}, catalog);
      const budget = parseBudget(ask).maxCents ?? Infinity;
      for (const c of r.cards) {
        expect(variant(c.variantId).stock, `${ask} -> ${c.name}`).toBeGreaterThan(0);
        expect(c.priceCents, `${ask} -> ${c.name}`).toBeLessThanOrEqual(budget);
      }
      // Little Ridge is fully out of stock in the demo data.
      expect(r.cards.map((c) => c.name)).not.toContain("Little Ridge Kids Bottle");
    }
    const explorerGreen = catalog.find((p) => p.shortName === "Explorer")!.variants.find((v) => v.color === "Dino Green")!;
    expect(explorerGreen.stock).toBe(0);
    const green = await respond("kids bottle in green", {}, catalog);
    expect(green.cards.map((c) => c.variantId)).not.toContain(explorerGreen.id);
  });

  it("says so honestly when nothing fits instead of breaking the budget", async () => {
    const r = await respond("hiking bottle under $20 that keeps water cold 24 hours", {}, catalog);
    expect(r.intent).toBe("no_match");
    expect(r.cards).toHaveLength(0);
    expect(r.answered).toBe(false);
    expect(r.chips[0]).toMatch(/under \$\d+/);
  });

  it("handles 'cheaper' and 'bigger' follow-ups using the conversation", async () => {
    const first = await respond("a bottle for hiking", {}, catalog);
    const firstMin = Math.min(...first.cards.map((c) => c.priceCents));
    const cheaper = await respond("cheaper", first.context, catalog);
    expect(cheaper.intent).toBe("followup");
    expect(cheaper.cards.length).toBeGreaterThan(0);
    for (const c of cheaper.cards) expect(c.priceCents).toBeLessThan(firstMin);

    const small = await respond("a 500ml bottle for the office", {}, catalog);
    const maxCap = Math.max(...small.cards.map((c) => variant(c.variantId).capacityMl ?? 0));
    const bigger = await respond("something bigger", small.context, catalog);
    expect(bigger.cards.length).toBeGreaterThan(0);
    for (const c of bigger.cards) expect(variant(c.variantId).capacityMl!).toBeGreaterThan(maxCap);
  });

  it("applies a colour follow-up to the previous request", async () => {
    const first = await respond("a leak-proof bottle for my 6 year old", {}, catalog);
    const pink = await respond("in pink?", first.context, catalog);
    expect(pink.cards[0].variantLabel).toMatch(/Pink/);
    expect(byId(pink.cards[0].productId).category).toBe("kids");
  });
});

describe("specific wishes", () => {
  it("sorts by price for 'cheapest' and stays in the asked category", async () => {
    const r = await respond("cheapest insulated bottle", {}, catalog);
    const prices = r.cards.map((c) => c.priceCents);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    const cheapestBottle = Math.min(...catalog.filter((p) => p.category === "bottles").flatMap((p) => p.variants.filter((v) => v.stock > 0).map((v) => v.priceCents)));
    expect(prices[0]).toBe(cheapestBottle);
    for (const c of r.cards) expect(byId(c.productId).category).toBe("bottles");
  });

  it("matches named features such as a chug lid", async () => {
    const r = await respond("gym bottle with a chug lid", {}, catalog);
    expect(r.cards[0].name).toBe("Pulse Sport Bottle");
  });

  it("starts a fresh search when a new kind of product is asked for mid-conversation", async () => {
    const first = await respond("gift for my dad who likes coffee", {}, catalog);
    const r = await respond("pink tumbler with a straw", first.context, catalog);
    expect(r.cards[0].name).toBe("Drift Straw Tumbler");
    expect(r.cards[0].variantLabel).toMatch(/Pink/);
  });
});

describe("comparisons", () => {
  it("compares two named products and highlights the winner per row", async () => {
    const r = await respond("compare the Summit and the Ridge", {}, catalog);
    expect(r.intent).toBe("compare");
    expect(r.compare!.products.map((p) => p.name)).toEqual(["Summit Insulated Bottle", "Ridge Trail Bottle"]);
    const row = (k: string) => r.compare!.rows.find((x) => x.key === k)!;
    expect(row("cold").best).toBe(0);
    expect(row("price").best).toBe(1);
    expect(row("weight").best).toBe(1);
    expect(row("leak").best).toBeNull();
  });

  it("compares the products it just showed when asked to 'compare these'", async () => {
    const first = await respond("coffee mug for my commute", {}, catalog);
    expect(first.cards.length).toBeGreaterThanOrEqual(2);
    const r = await respond("compare these", first.context, catalog);
    expect(r.intent).toBe("compare");
    expect(r.compare!.products.map((p) => p.slug)).toEqual(first.cards.map((c) => c.slug));
  });
});

describe("orders, policies and the unknown", () => {
  it("asks for the email, then only reveals an order when the email matches", async () => {
    const ask = await respond("where is my order TB-1042", {}, catalog, deps);
    expect(ask.reply).toMatch(/email/i);
    expect(ask.order).toBeUndefined();
    const wrong = await respond("someone@else.com", ask.context, catalog, deps);
    expect(wrong.order).toBeUndefined();
    expect(wrong.reply).toMatch(/couldn't find/i);
    const right = await respond("where is my order TB-1042? my email is ALEX@example.com", {}, catalog, deps);
    expect(right.order?.number).toBe("TB-1042");
    expect(right.reply).toContain("TB-1042");
  });

  it("answers policy questions from the store policy", async () => {
    const r = await respond("do you have free shipping over $50?", {}, catalog);
    expect(r.intent).toBe("policy");
    expect(r.reply).toMatch(/Orders over \$50 ship free/);
    const w = await respond("is there a warranty?", {}, catalog);
    expect(w.reply).toMatch(/lifetime warranty/i);
  });

  it("flags questions it cannot answer", async () => {
    const r = await respond("do you sell water filters?", {}, catalog);
    expect(r.answered).toBe(false);
    expect(r.cards).toHaveLength(0);
  });

  it("rejects AI wording that invents prices or products", async () => {
    const r = await respond("I need something for hiking that keeps water cold all day, under $35", {}, catalog);
    expect(wordingIsSafe("The Summit at $34 is a great pick for long hikes.", r, catalog)).toBe(true);
    expect(wordingIsSafe("The Summit is only $19 today!", r, catalog)).toBe(false);
    expect(wordingIsSafe("You might also love the Canyon.", r, catalog)).toBe(false);
  });
});
