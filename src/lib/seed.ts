// Fills the database with the demo catalog, a demo customer, about 60 days of
// orders and AI-shopper conversations. A fixed random seed makes every run
// produce the same data (dates are relative to now). Writes are batched, so a
// full reseed takes a few seconds even against a remote Postgres database.
// Used by `npm run db:seed`, the Vercel build (only when the database is
// empty) and the daily /api/cron/reset-demo job.
import type { Prisma, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { STORE } from "./catalog-config";
import { CATALOG, imagePath } from "./catalog-data";
import { toCatalogProduct } from "./catalog";
import { isPostgres } from "./db";
import { computeTotals } from "./pricing";
import { respond } from "./shopper/engine";

export const DEMO_CUSTOMER = { email: "alex@example.com", password: "demo1234", name: "Alex Morgan" };

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Olivia", "Liam", "Emma", "Noah", "Ava", "Elijah", "Sophia", "James", "Isabella", "Lucas", "Mia", "Mason", "Amelia", "Ethan", "Harper", "Logan", "Ella", "Jacob", "Aria", "Michael", "Chloe", "Daniel", "Layla", "Henry", "Nora", "Jackson", "Zoe", "Sebastian", "Riley", "Aiden", "Grace", "Matthew", "Lily", "Samuel", "Hannah", "David", "Leah", "Joseph", "Stella", "Carter"];
const LAST = ["Smith", "Johnson", "Garcia", "Brown", "Miller", "Davis", "Martinez", "Lopez", "Wilson", "Anderson", "Taylor", "Thomas", "Moore", "Lee", "Clark", "Lewis", "Walker", "Hall", "Young", "King", "Wright", "Scott", "Green", "Baker", "Adams", "Nelson", "Hill", "Campbell"];
const PLACES = [
  ["Denver", "CO", "80202"], ["Austin", "TX", "78701"], ["Portland", "OR", "97205"], ["Seattle", "WA", "98101"], ["Boulder", "CO", "80302"],
  ["Salt Lake City", "UT", "84101"], ["Asheville", "NC", "28801"], ["Burlington", "VT", "05401"], ["San Diego", "CA", "92101"], ["Chicago", "IL", "60601"],
  ["Boston", "MA", "02108"], ["Minneapolis", "MN", "55401"], ["Phoenix", "AZ", "85004"], ["Nashville", "TN", "37203"], ["Atlanta", "GA", "30303"],
] as const;
const STREETS = ["Maple Ave", "Oak St", "Pine Rd", "Cedar Ln", "Lakeview Dr", "Park Blvd", "River Rd", "Aspen Ct", "Hillcrest Ave", "Elm St"];

/** Questions real shoppers ask; the engine answers each one for the sample chats. */
const QUESTIONS = [
  "noise cancelling headphones under $100",
  "gift for my dad under $50",
  "waterproof running shoes",
  "something for a 6 year old",
  "laptop bag that fits 15 inch",
  "non-stick pan that's dishwasher safe",
  "a bottle that keeps water cold all day",
  "compare the Aurora Pro and the Aurora Lite",
  "hoodie in medium",
  "running shoes in size 9",
  "laptop for school under $1000",
  "gaming headset",
  "birthday gift for my mom",
  "vegan moisturizer for sensitive skin",
  "sunscreen for the beach",
  "housewarming gift under $60",
  "yoga mat",
  "tent for 2 people",
  "toy for a toddler",
  "do you ship to Canada?",
  "what is your return policy",
  "is there a warranty?",
  "do you sell drones?",
  "do you sell sofas?",
  "laptop under $300",
  "air fryer for a family",
  "coffee maker for the office",
  "smartwatch with long battery life",
  "beard trimmer for my husband",
  "rain boots for my 5 year old",
  "stocking stuffers",
  "compare Pebble and Sprint",
  "can you gift wrap my order?",
  "4k monitor for work",
  "travel mug that keeps coffee hot",
  "waterproof speaker for the pool",
  "do you sell water filters?",
  "kids headphones for a 4 year old",
  "wireless earbuds for running",
  "a rain jacket in large",
];

const CHUNK = 400;
async function inChunks<T>(rows: T[], write: (batch: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += CHUNK) await write(rows.slice(i, i + CHUNK));
}

const TABLES = ["ChatMessage", "OrderEvent", "OrderItem", "Order", "ChatSession", "StockAdjustment", "Review", "Variant", "Product", "Customer"];
const SERIAL_TABLES = ["Product", "Variant", "Review", "Customer", "Order", "OrderItem", "OrderEvent", "StockAdjustment", "ChatMessage"];

async function wipe(prisma: PrismaClient) {
  if (isPostgres()) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${TABLES.map((t) => `"${t}"`).join(", ")} RESTART IDENTITY CASCADE`);
    return;
  }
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
  // Reset ids so they are stable between runs.
  await prisma.$executeRawUnsafe("DELETE FROM sqlite_sequence").catch(() => undefined);
}

/** After inserting explicit ids, move each Postgres id sequence past the largest id. */
async function fixSequences(prisma: PrismaClient) {
  if (!isPostgres()) return;
  for (const t of SERIAL_TABLES) {
    await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${t}"', 'id'), COALESCE((SELECT MAX(id) FROM "${t}"), 0) + 1, false)`);
  }
}

export async function seedDemoData(prisma: PrismaClient, opts: { log?: boolean } = {}) {
  const started = Date.now();
  const rand = mulberry32(20261226);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const now = new Date();
  const DAY = 86400000;

  await wipe(prisma);

  // ------------------------------------------------------------ catalog
  const products: Prisma.ProductCreateManyInput[] = [];
  const variants: { id: number; productId: number; sku: string; size: string; sizeValue: number | null; color: string; colorHex: string; priceCents: number; stock: number; image: string }[] = [];
  const reviews: { productId: number; author: string; rating: number; title: string; body: string; createdAt: Date }[] = [];
  let variantId = 0;
  for (const [i, p] of CATALOG.entries()) {
    const id = i + 1;
    const avg = p.reviews.reduce((a, r) => a + r[1], 0) / p.reviews.length;
    const rating = Math.min(5, Math.round((avg * 0.5 + (4.3 + ((i * 37) % 7) / 10) * 0.5) * 10) / 10);
    products.push({
      id,
      slug: p.slug,
      name: p.name,
      shortName: p.shortName,
      category: p.category,
      kind: p.kind,
      tagline: p.tagline,
      description: p.description,
      specs: JSON.stringify(p.specs),
      tags: p.tags.join(","),
      ageRange: p.ageRange ?? null,
      sizeType: p.sizeType,
      art: p.art,
      featured: !!p.featured,
      rating,
      reviewCount: 40 + ((i * 197 + 311) % 860),
      createdAt: new Date(now.getTime() - (120 - i) * DAY),
    });
    const combos = p.sizes.flatMap((s) => p.colors.map((c) => ({ s, c })));
    combos.forEach(({ s, c }, j) => {
      const stock = Array.isArray(p.stock) ? (p.stock[j] ?? p.stock[p.stock.length - 1]) : p.stock;
      const code = (x: string, n: number) => x.replace(/[^A-Za-z0-9]/g, "").slice(0, n).toUpperCase();
      variants.push({
        id: ++variantId,
        productId: id,
        sku: [`FW${String(id).padStart(3, "0")}`, code(s.label, 6) || "OS", code(c.name, 4) || "STD"].join("-"),
        size: s.label,
        sizeValue: s.value ?? null,
        color: c.name,
        colorHex: c.hex,
        priceCents: s.priceCents,
        stock,
        image: imagePath(p.slug, c.name),
      });
    });
    p.reviews.forEach(([author, r, title, body], k) => reviews.push({ productId: id, author, rating: r, title, body, createdAt: new Date(now.getTime() - (k * 9 + (i % 20) + 3) * DAY) }));
  }
  await prisma.product.createMany({ data: products });
  await inChunks(variants, (data) => prisma.variant.createMany({ data }));
  await inChunks(reviews, (data) => prisma.review.createMany({ data }));

  // ------------------------------------------------------------ customers
  const customers: { id: number; email: string; name: string; passwordHash: string | null; createdAt: Date }[] = [{ id: 1, email: DEMO_CUSTOMER.email, name: DEMO_CUSTOMER.name, passwordHash: await bcrypt.hash(DEMO_CUSTOMER.password, 10), createdAt: new Date(now.getTime() - 70 * DAY) }];
  for (let i = 0; i < 48; i++) {
    const first = FIRST[i % FIRST.length];
    const last = LAST[(i * 7) % LAST.length];
    customers.push({ id: i + 2, email: `${first}.${last}${i}@example.com`.toLowerCase(), name: `${first} ${last}`, passwordHash: null, createdAt: new Date(now.getTime() - between(20, 120) * DAY) });
  }
  await prisma.customer.createMany({ data: customers });

  // ------------------------------------------------------------ engine answers for sample chats
  const rows = await prisma.product.findMany({ include: { variants: { orderBy: [{ sizeValue: "asc" }, { id: "asc" }] } }, orderBy: { id: "asc" } });
  const catalog = rows.map(toCatalogProduct);
  const answers = new Map<string, Awaited<ReturnType<typeof respond>>>();
  for (const q of QUESTIONS) answers.set(q, await respond(q, {}, catalog));

  // Products are picked for orders with weights: everyday items sell more often than laptops.
  const weighted: { p: (typeof rows)[number]; w: number }[] = rows.map((p) => {
    const price = Math.min(...p.variants.map((v) => v.priceCents));
    const cat: Record<string, number> = { clothing: 3, electronics: 2.4, home: 2.2, beauty: 2.6, sports: 2.8, kids: 2.2 };
    return { p, w: (cat[p.category] ?? 1) * (p.featured ? 2 : 1) * (price > 30000 ? 0.25 : price > 15000 ? 0.5 : 1) };
  });
  const totalW = weighted.reduce((s, x) => s + x.w, 0);
  const pickProduct = () => {
    let r = rand() * totalW;
    for (const x of weighted) if ((r -= x.w) <= 0) return x.p;
    return weighted[weighted.length - 1].p;
  };

  const dayStart = (daysAgo: number) => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - daysAgo);
    return d;
  };

  const sessions: { id: string; createdAt: Date }[] = [];
  const messages: { sessionId: string; role: string; text: string; intent: string | null; answered: boolean; productIds: string; createdAt: Date }[] = [];
  const orders: Prisma.OrderCreateManyInput[] = [];
  const items: { orderId: number; productId: number; variantId: number; name: string; variantLabel: string; unitPriceCents: number; quantity: number }[] = [];
  const events: { orderId: number; status: string; note: string | null; createdAt: Date }[] = [];

  let orderIndex = 0;
  for (let daysAgo = 59; daysAgo >= 0; daysAgo--) {
    const start = dayStart(daysAgo);
    const weekday = start.getDay();
    const trend = Math.round((59 - daysAgo) / 15);
    const maxHour = daysAgo === 0 ? Math.max(1, now.getHours()) : 22;
    const at = () => {
      const d = new Date(start);
      d.setHours(between(Math.min(7, maxHour - 1), maxHour - 1), between(0, 59), between(0, 59));
      return d.getTime() > now.getTime() ? new Date(now.getTime() - between(5, 50) * 60000) : d;
    };

    // AI-shopper conversations for the day
    const sessionIds: string[] = [];
    const chats = between(3, 6) + trend;
    for (let c = 0; c < chats; c++) {
      const when = at();
      const id = `seed${String(sessions.length + 1).padStart(5, "0")}`;
      sessions.push({ id, createdAt: when });
      sessionIds.push(id);
      const turns = between(1, 3);
      for (let k = 0; k < turns; k++) {
        const q = pick(QUESTIONS);
        const a = answers.get(q)!;
        const t1 = new Date(when.getTime() + k * 70000);
        messages.push({ sessionId: id, role: "user", text: q, intent: a.intent, answered: a.answered, productIds: "", createdAt: t1 });
        messages.push({ sessionId: id, role: "assistant", text: a.reply, intent: a.intent, answered: a.answered, productIds: a.cards.map((x) => x.productId).join(","), createdAt: new Date(t1.getTime() + 1500) });
      }
    }

    const count = between(3, 7) + trend + (weekday === 0 || weekday === 6 ? 2 : 0) - (daysAgo === 0 ? 3 : 0);
    for (let n = 0; n < Math.max(1, count); n++) {
      orderIndex++;
      const orderId = orderIndex;
      const createdAt = at();
      const isDemo = orderIndex === 42 || rand() < 0.03;
      const customer = isDemo ? customers[0] : rand() < 0.45 ? pick(customers.slice(1, 20)) : pick(customers.slice(1));
      const lineCount = rand() < 0.55 ? 1 : rand() < 0.75 ? 2 : 3;
      const chosen = new Map<number, { v: (typeof rows)[number]["variants"][number]; p: (typeof rows)[number]; qty: number }>();
      for (let l = 0; l < lineCount; l++) {
        const p = pickProduct();
        const v = pick(p.variants);
        const existing = chosen.get(v.id);
        chosen.set(v.id, { v, p, qty: (existing?.qty ?? 0) + (rand() < 0.85 ? 1 : 2) });
      }
      const lines = [...chosen.values()];
      const r = rand();
      const code = r < 0.14 ? "WELCOME10" : r < 0.18 ? "FREESHIP" : r < 0.22 ? "SAVE5" : null;
      const priced = lines.map((l) => ({ unitPriceCents: l.v.priceCents, quantity: l.qty }));
      const totals = computeTotals(priced, code);
      const finalTotals = totals.discountError ? computeTotals(priced) : totals;

      const path = ["Paid"];
      if (daysAgo >= 1) path.push("Packed");
      if (daysAgo >= 2) path.push("Shipped");
      if (daysAgo >= 5 && (daysAgo >= 7 || rand() < 0.5)) path.push("Delivered");
      if (orderIndex !== 42 && rand() < 0.035) path.splice(Math.min(path.length, 2), 9, "Cancelled");
      const offsetH: Record<string, number> = { Paid: 0.02, Packed: 16 + between(0, 8), Shipped: 40 + between(0, 10), Delivered: 100 + between(0, 30), Cancelled: 20 };
      const evs = path.map((status) => ({
        orderId,
        status,
        note: status === "Paid" ? "Payment received (demo)" : null,
        createdAt: new Date(Math.min(now.getTime() - 60000, createdAt.getTime() + offsetH[status] * 3600000)),
      }));
      const place = pick(PLACES);
      const fromChat = sessionIds.length && rand() < 0.24 ? pick(sessionIds) : null;
      const number = `${STORE.orderPrefix}-${1000 + orderId}`;
      orders.push({
        id: orderId,
        number,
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
        discountCode: totals.discountError ? null : finalTotals.discountCode,
        status: path[path.length - 1],
        paymentRef: `DEMO-${number}`,
        paymentMethod: "demo",
        chatSessionId: fromChat,
        createdAt,
        updatedAt: evs[evs.length - 1].createdAt,
      });
      for (const l of lines) {
        items.push({
          orderId,
          productId: l.p.id,
          variantId: l.v.id,
          name: l.p.name,
          variantLabel: [l.v.size !== "One size" ? l.v.size : null, l.v.color || null].filter(Boolean).join(" · "),
          unitPriceCents: l.v.priceCents,
          quantity: l.qty,
        });
      }
      events.push({ orderId, status: "Pending", note: "Order placed", createdAt }, ...evs);
    }
  }

  await inChunks(sessions, (data) => prisma.chatSession.createMany({ data }));
  await inChunks(messages, (data) => prisma.chatMessage.createMany({ data }));
  await inChunks(orders, (data) => prisma.order.createMany({ data }));
  await inChunks(items, (data) => prisma.orderItem.createMany({ data }));
  await inChunks(events, (data) => prisma.orderEvent.createMany({ data }));
  await fixSequences(prisma);

  const result = { products: products.length, variants: variants.length, customers: customers.length, orders: orders.length, chats: sessions.length, ms: Date.now() - started };
  if (opts.log) {
    console.log(`Seeded ${result.products} products (${result.variants} variants), ${result.customers} customers, ${result.orders} orders and ${result.chats} AI-shopper conversations in ${(result.ms / 1000).toFixed(1)}s.`);
    console.log(`Demo customer: ${DEMO_CUSTOMER.email} / ${DEMO_CUSTOMER.password}`);
  }
  return result;
}
