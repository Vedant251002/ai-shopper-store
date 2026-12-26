// Fills the database with the demo catalog, a demo customer, about 60 days of
// orders and AI-shopper conversations. Uses a fixed random seed, so every run
// produces the same data (dates are relative to today).
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CATALOG, imagePath } from "../src/lib/catalog-data";
import { computeTotals } from "../src/lib/pricing";
import { toCatalogProduct } from "../src/lib/catalog";
import { respond } from "../src/lib/shopper/engine";

const prisma = new PrismaClient();

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261226);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));

export const DEMO_CUSTOMER = { email: "alex@example.com", password: "demo1234", name: "Alex Morgan" };

const FIRST = ["Olivia", "Liam", "Emma", "Noah", "Ava", "Elijah", "Sophia", "James", "Isabella", "Lucas", "Mia", "Mason", "Amelia", "Ethan", "Harper", "Logan", "Ella", "Jacob", "Aria", "Michael", "Chloe", "Daniel", "Layla", "Henry", "Nora", "Jackson", "Zoe", "Sebastian", "Riley", "Aiden", "Grace", "Matthew", "Lily", "Samuel", "Hannah", "David", "Leah", "Joseph", "Stella", "Carter"];
const LAST = ["Smith", "Johnson", "Garcia", "Brown", "Miller", "Davis", "Martinez", "Lopez", "Wilson", "Anderson", "Taylor", "Thomas", "Moore", "Lee", "Clark", "Lewis", "Walker", "Hall", "Young", "King", "Wright", "Scott", "Green", "Baker", "Adams", "Nelson", "Hill", "Campbell"];
const PLACES = [
  ["Denver", "CO", "80202"], ["Austin", "TX", "78701"], ["Portland", "OR", "97205"], ["Seattle", "WA", "98101"], ["Boulder", "CO", "80302"],
  ["Salt Lake City", "UT", "84101"], ["Asheville", "NC", "28801"], ["Burlington", "VT", "05401"], ["San Diego", "CA", "92101"], ["Chicago", "IL", "60601"],
  ["Boston", "MA", "02108"], ["Minneapolis", "MN", "55401"], ["Phoenix", "AZ", "85004"], ["Nashville", "TN", "37203"], ["Atlanta", "GA", "30303"],
] as const;
const STREETS = ["Maple Ave", "Oak St", "Pine Rd", "Cedar Ln", "Lakeview Dr", "Summit Blvd", "River Rd", "Aspen Ct", "Hillcrest Ave", "Elm St"];

const QUESTIONS = [
  "I need something for hiking that keeps water cold all day, under $35",
  "a leak-proof bottle for my 6 year old",
  "compare the Summit and the Ridge",
  "what's a good gift under $25?",
  "best tumbler for iced coffee",
  "coffee mug for my commute that won't leak",
  "lightweight bottle for trail running",
  "gym bottle with a chug lid",
  "dishwasher safe bottle for the office",
  "1L bottle for camping",
  "do you ship to Canada?",
  "what is your return policy",
  "bottle for cycling under $25",
  "pink tumbler with a straw",
  "something for my toddler",
  "is the Summit dishwasher safe?",
  "gift for my dad who likes coffee",
  "how long does shipping take",
  "is there a warranty?",
  "bottle that keeps tea hot",
  "cheapest insulated bottle",
  "do you sell water filters?",
  "can I get it engraved with a name?",
  "do you have a 2 litre jug?",
  "glass bottle options",
  "hiking bottle under $20 that keeps water cold 24 hours",
  "stainless straws",
  "bottle cleaning brush",
  "compare Cove and Commuter",
  "kids bottle in green",
];

async function main() {
  // Wipe in dependency order and reset ids so they are stable between runs.
  await prisma.chatMessage.deleteMany();
  await prisma.orderEvent.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.chatSession.deleteMany();
  await prisma.stockAdjustment.deleteMany();
  await prisma.review.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.$executeRawUnsafe("DELETE FROM sqlite_sequence");

  // Catalog
  for (const [i, p] of CATALOG.entries()) {
    const variants = p.sizes.flatMap((s) => p.colors.map((c) => ({ s, c })));
    const stocks = variants.map((_, j) => (Array.isArray(p.stock) ? (p.stock[j] ?? p.stock[p.stock.length - 1]) : p.stock));
    const avg = p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length;
    const rating = Math.round((avg * 0.5 + (4.3 + ((i * 37) % 7) / 10) * 0.5) * 10) / 10;
    await prisma.product.create({
      data: {
        slug: p.slug,
        name: p.name,
        shortName: p.shortName,
        category: p.category,
        tagline: p.tagline,
        description: p.description,
        coldHours: p.coldHours,
        hotHours: p.hotHours,
        weightG: p.weightG,
        material: p.material,
        dishwasherSafe: p.dishwasherSafe,
        bpaFree: p.bpaFree,
        leakProof: p.leakProof,
        useCases: p.useCases.join(","),
        ageRange: p.ageRange ?? null,
        shape: p.shape,
        featured: !!p.featured,
        rating: Math.min(5, rating),
        reviewCount: 60 + ((i * 197 + 311) % 840),
        variants: {
          create: variants.map(({ s, c }, j) => ({
            sku: `TH-${p.shortName.replace(/[^A-Za-z]/g, "").slice(0, 6).toUpperCase()}-${s.size.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}-${c.name.replace(/[^A-Za-z]/g, "").slice(0, 4).toUpperCase()}`,
            size: s.size,
            capacityMl: s.capacityMl,
            color: c.name,
            colorHex: c.hex,
            priceCents: s.priceCents,
            stock: stocks[j],
            image: imagePath(p.slug, c.name),
          })),
        },
        reviews: {
          create: p.reviews.map((r, k) => ({ ...r, createdAt: new Date(Date.now() - (k * 9 + i + 3) * 86400000) })),
        },
      },
    });
  }

  // Customers
  const demo = await prisma.customer.create({
    data: { email: DEMO_CUSTOMER.email, name: DEMO_CUSTOMER.name, passwordHash: await bcrypt.hash(DEMO_CUSTOMER.password, 10), createdAt: new Date(Date.now() - 70 * 86400000) },
  });
  const customers = [demo];
  for (let i = 0; i < 48; i++) {
    const first = FIRST[i % FIRST.length];
    const last = LAST[(i * 7) % LAST.length];
    customers.push(
      await prisma.customer.create({
        data: { email: `${first}.${last}${i}@example.com`.toLowerCase(), name: `${first} ${last}`, createdAt: new Date(Date.now() - between(20, 120) * 86400000) },
      }),
    );
  }

  const products = await prisma.product.findMany({ include: { variants: true } });
  const catalog = products.map((p) => toCatalogProduct({ ...p, variants: [...p.variants].sort((a, b) => (a.capacityMl ?? 0) - (b.capacityMl ?? 0)) }));
  const weighted = products.flatMap((p) => {
    const w = p.category === "bottles" ? 4 : p.category === "tumblers" ? 3 : p.category === "kids" ? 2 : 1;
    return Array.from({ length: w * (p.featured ? 2 : 1) }, () => p);
  });

  // Pre-compute engine answers for the question pool (real engine output).
  const answers = new Map<string, Awaited<ReturnType<typeof respond>>>();
  for (const q of QUESTIONS) answers.set(q, await respond(q, {}, catalog));

  const now = new Date();
  const dayStart = (daysAgo: number) => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - daysAgo);
    return d;
  };

  let orderIndex = 0;
  for (let daysAgo = 59; daysAgo >= 0; daysAgo--) {
    const start = dayStart(daysAgo);
    const weekday = start.getDay();
    const trend = Math.round((59 - daysAgo) / 15);
    const maxHour = daysAgo === 0 ? Math.max(1, now.getHours()) : 22;
    const at = () => {
      const d = new Date(start);
      d.setHours(between(Math.min(7, maxHour - 1), maxHour - 1), between(0, 59), between(0, 59));
      return d;
    };

    // AI-shopper conversations for the day
    const sessionIds: string[] = [];
    const chats = between(3, 6) + trend;
    for (let c = 0; c < chats; c++) {
      const when = at();
      const turns = between(1, 3);
      const msgs: { role: string; text: string; intent: string | null; answered: boolean; productIds: string; createdAt: Date }[] = [];
      for (let k = 0; k < turns; k++) {
        const q = pick(QUESTIONS);
        const a = answers.get(q)!;
        const t1 = new Date(when.getTime() + k * 70000);
        msgs.push({ role: "user", text: q, intent: a.intent, answered: a.answered, productIds: "", createdAt: t1 });
        msgs.push({ role: "assistant", text: a.reply, intent: a.intent, answered: a.answered, productIds: a.cards.map((x) => x.productId).join(","), createdAt: new Date(t1.getTime() + 1500) });
      }
      const s = await prisma.chatSession.create({ data: { createdAt: when, messages: { create: msgs } } });
      sessionIds.push(s.id);
    }

    const count = between(3, 7) + trend + (weekday === 0 || weekday === 6 ? 2 : 0) - (daysAgo === 0 ? 3 : 0);
    for (let n = 0; n < Math.max(1, count); n++) {
      orderIndex++;
      const createdAt = at();
      const isDemo = orderIndex === 42 || rand() < 0.03;
      const customer = isDemo ? demo : rand() < 0.45 ? pick(customers.slice(1, 20)) : pick(customers.slice(1));
      const lineCount = rand() < 0.55 ? 1 : rand() < 0.75 ? 2 : 3;
      const chosen = new Map<number, { v: (typeof products)[number]["variants"][number]; p: (typeof products)[number]; qty: number }>();
      for (let l = 0; l < lineCount; l++) {
        const p = pick(weighted);
        const v = pick(p.variants);
        const existing = chosen.get(v.id);
        chosen.set(v.id, { v, p, qty: (existing?.qty ?? 0) + (rand() < 0.8 ? 1 : 2) });
      }
      const lines = [...chosen.values()];
      const r = rand();
      const code = r < 0.14 ? "WELCOME10" : r < 0.18 ? "FREESHIP" : r < 0.22 ? "TRAIL5" : null;
      const totals = computeTotals(lines.map((l) => ({ unitPriceCents: l.v.priceCents, quantity: l.qty })), code);
      const appliedCode = totals.discountError ? null : totals.discountCode;
      const finalTotals = totals.discountError ? computeTotals(lines.map((l) => ({ unitPriceCents: l.v.priceCents, quantity: l.qty }))) : totals;

      const path = ["Paid"];
      if (daysAgo >= 1) path.push("Packed");
      if (daysAgo >= 2) path.push("Shipped");
      if (daysAgo >= 5 && (daysAgo >= 7 || rand() < 0.5)) path.push("Delivered");
      if (orderIndex !== 42 && rand() < 0.035) path.splice(Math.min(path.length, 2), 9, "Cancelled");
      const offsetH: Record<string, number> = { Paid: 0.02, Packed: 16 + between(0, 8), Shipped: 40 + between(0, 10), Delivered: 100 + between(0, 30), Cancelled: 20 };
      const events = path.map((status) => ({
        status,
        note: status === "Paid" ? "Payment received (demo)" : null,
        createdAt: new Date(Math.min(now.getTime() - 60000, createdAt.getTime() + offsetH[status] * 3600000)),
      }));
      const place = pick(PLACES);
      const fromChat = sessionIds.length && rand() < 0.24 ? pick(sessionIds) : null;

      await prisma.order.create({
        data: {
          number: `TB-${1000 + orderIndex}`,
          customerId: customer.id,
          email: customer.email,
          name: customer.name,
          address1: `${between(10, 9900)} ${pick(STREETS)}`,
          city: place[0],
          state: place[1],
          zip: place[2],
          subtotalCents: finalTotals.subtotalCents,
          discountCents: finalTotals.discountCents,
          shippingCents: finalTotals.shippingCents,
          totalCents: finalTotals.totalCents,
          discountCode: appliedCode,
          status: path[path.length - 1],
          paymentRef: `DEMO-TB-${1000 + orderIndex}`,
          paymentMethod: "demo",
          chatSessionId: fromChat,
          createdAt,
          updatedAt: events[events.length - 1].createdAt,
          items: {
            create: lines.map((l) => ({
              productId: l.p.id,
              variantId: l.v.id,
              name: l.p.name,
              variantLabel: [l.v.size !== "One size" ? l.v.size : null, l.v.color].filter(Boolean).join(" · "),
              unitPriceCents: l.v.priceCents,
              quantity: l.qty,
            })),
          },
          events: { create: [{ status: "Pending", note: "Order placed", createdAt }, ...events] },
        },
      });
    }
  }

  const [o, s] = await Promise.all([prisma.order.count(), prisma.chatSession.count()]);
  console.log(`Seeded ${products.length} products, ${customers.length} customers, ${o} orders, ${s} AI-shopper conversations.`);
  console.log(`Demo customer: ${DEMO_CUSTOMER.email} / ${DEMO_CUSTOMER.password}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
