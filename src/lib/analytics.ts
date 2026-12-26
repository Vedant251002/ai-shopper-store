// Figures for the owner's dashboard.
import { prisma } from "./db";

const SOLD = { notIn: ["Cancelled", "Pending"] };

export function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export async function dashboardData(now = new Date()) {
  const today = startOfDay(now);
  const d7 = new Date(today.getTime() - 6 * 86400000);
  const d30 = new Date(today.getTime() - 29 * 86400000);
  const d60 = new Date(today.getTime() - 59 * 86400000);

  const [orders, items, sessions, lowStock, recent] = await Promise.all([
    prisma.order.findMany({ where: { createdAt: { gte: d60 } }, select: { id: true, totalCents: true, createdAt: true, status: true, chatSessionId: true } }),
    prisma.orderItem.findMany({
      where: { order: { createdAt: { gte: d30 }, status: SOLD } },
      select: { quantity: true, unitPriceCents: true, product: { select: { id: true, name: true, category: true } } },
    }),
    prisma.chatSession.findMany({ where: { createdAt: { gte: d30 } }, select: { id: true, _count: { select: { orders: true } } } }),
    prisma.variant.findMany({ where: { stock: { lte: 2 }, product: { active: true } }, include: { product: { select: { name: true, id: true } } }, orderBy: { stock: "asc" } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, number: true, name: true, totalCents: true, status: true, createdAt: true, chatSessionId: true } }),
  ]);

  const sold = orders.filter((o) => o.status !== "Cancelled" && o.status !== "Pending");
  const sum = (from: Date, to = new Date(8.64e15)) => sold.filter((o) => o.createdAt >= from && o.createdAt < to).reduce((s, o) => s + o.totalCents, 0);
  const count = (from: Date, to = new Date(8.64e15)) => sold.filter((o) => o.createdAt >= from && o.createdAt < to).length;

  const prev30 = new Date(d30.getTime() - 30 * 86400000);
  const revenue30 = sum(d30);
  const revenuePrev30 = sum(prev30, d30);
  const orders30 = count(d30);
  const ordersPrev30 = count(prev30, d30);

  const byDay = Array.from({ length: 30 }, (_, i) => {
    const day = new Date(d30.getTime() + i * 86400000);
    const next = new Date(day.getTime() + 86400000);
    return { date: day, key: dayKey(day), revenue: sum(day, next), orders: count(day, next) };
  });

  const productMap = new Map<number, { name: string; revenue: number; units: number }>();
  const categoryMap = new Map<string, number>();
  for (const it of items) {
    const rev = it.unitPriceCents * it.quantity;
    const p = productMap.get(it.product.id) ?? { name: it.product.name, revenue: 0, units: 0 };
    p.revenue += rev;
    p.units += it.quantity;
    productMap.set(it.product.id, p);
    categoryMap.set(it.product.category, (categoryMap.get(it.product.category) ?? 0) + rev);
  }

  const chatSessions = sessions.length;
  const converted = sessions.filter((s) => s._count.orders > 0).length;
  const aiRevenue30 = sold.filter((o) => o.chatSessionId && o.createdAt >= d30).reduce((s, o) => s + o.totalCents, 0);

  return {
    revenueToday: sum(today),
    ordersToday: count(today),
    revenue7: sum(d7),
    revenue30,
    revenuePrev30,
    orders30,
    ordersPrev30,
    aov30: orders30 ? Math.round(revenue30 / orders30) : 0,
    aovPrev30: ordersPrev30 ? Math.round(revenuePrev30 / ordersPrev30) : 0,
    chatSessions,
    converted,
    conversionRate: chatSessions ? converted / chatSessions : 0,
    aiRevenue30,
    byDay,
    topProducts: [...productMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    byCategory: [...categoryMap.entries()].map(([category, revenue]) => ({ category, revenue })).sort((a, b) => b.revenue - a.revenue),
    lowStock,
    recent,
  };
}
