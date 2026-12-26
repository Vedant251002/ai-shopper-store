// Cart quotes, checkout, order status changes and order lookup.
// Prices always come from the database, never from the browser.
import { z } from "zod";
import { STORE } from "./catalog-config";
import { prisma } from "./db";
import { computeTotals, type Totals } from "./pricing";
import { getPaymentProvider } from "./payments";

export const cartItemSchema = z.object({
  variantId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(20),
});
export const cartSchema = z.array(cartItemSchema).max(50);
export type CartItemInput = z.infer<typeof cartItemSchema>;

export const customerSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  name: z.string().trim().min(2, "Please enter your full name.").max(80),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  address1: z.string().trim().min(3, "Please enter your street address.").max(120),
  address2: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Please enter your city.").max(60),
  state: z.string().trim().min(2, "Please enter your state.").max(40),
  zip: z.string().trim().regex(/^\d{5}(-\d{4})?$/, "Please enter a 5-digit ZIP code."),
});
export type CustomerInput = z.infer<typeof customerSchema>;

export const STATUSES = ["Pending", "Paid", "Packed", "Shipped", "Delivered", "Cancelled"] as const;
export type OrderStatus = (typeof STATUSES)[number];

const NEXT: Record<string, OrderStatus[]> = {
  Pending: ["Paid", "Cancelled"],
  Paid: ["Packed", "Cancelled"],
  Packed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: [],
};

export function allowedNextStatuses(status: string): OrderStatus[] {
  return NEXT[status] ?? [];
}

export class CheckoutError extends Error {}

// Generous transaction limits so a remote database (e.g. Neon waking from
// idle) doesn't time out mid-order.
const TX = { maxWait: 10000, timeout: 20000 };

export interface QuoteLine {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  variantLabel: string;
  image: string;
  unitPriceCents: number;
  quantity: number;
  stock: number;
  problem: string | null;
}

function mergeItems(items: CartItemInput[]) {
  const map = new Map<number, number>();
  for (const i of items) map.set(i.variantId, Math.min(20, (map.get(i.variantId) ?? 0) + i.quantity));
  return [...map.entries()].map(([variantId, quantity]) => ({ variantId, quantity }));
}

export function variantLabel(v: { size: string; color: string }) {
  return [v.size !== "One size" ? v.size : null, v.color].filter(Boolean).join(" · ");
}

export async function quoteCart(items: CartItemInput[], code?: string | null): Promise<{ lines: QuoteLine[]; totals: Totals; removed: number }> {
  const merged = mergeItems(cartSchema.parse(items));
  const variants = await prisma.variant.findMany({
    where: { id: { in: merged.map((m) => m.variantId) }, product: { active: true } },
    include: { product: true },
  });
  const byId = new Map(variants.map((v) => [v.id, v]));
  const lines: QuoteLine[] = [];
  for (const m of merged) {
    const v = byId.get(m.variantId);
    if (!v) continue;
    let problem: string | null = null;
    if (v.stock <= 0) problem = "Out of stock";
    else if (m.quantity > v.stock) problem = `Only ${v.stock} left`;
    lines.push({
      variantId: v.id,
      productId: v.productId,
      slug: v.product.slug,
      name: v.product.name,
      variantLabel: variantLabel(v),
      image: v.image,
      unitPriceCents: v.priceCents,
      quantity: m.quantity,
      stock: v.stock,
      problem,
    });
  }
  const priced = lines.filter((l) => !l.problem);
  return { lines, totals: computeTotals(priced, code), removed: merged.length - lines.length };
}

export interface CreateOrderInput {
  items: CartItemInput[];
  customer: CustomerInput;
  discountCode?: string | null;
  customerId?: number | null;
  chatSessionId?: string | null;
}

export async function createOrder(input: CreateOrderInput) {
  const items = mergeItems(cartSchema.parse(input.items));
  if (items.length === 0) throw new CheckoutError("Your cart is empty.");
  const customer = customerSchema.parse(input.customer);

  let chatSessionId: string | null = null;
  if (input.chatSessionId) {
    const s = await prisma.chatSession.findUnique({ where: { id: input.chatSessionId }, select: { id: true } });
    chatSessionId = s?.id ?? null;
  }

  // Reserve stock and create the order in one transaction.
  const order = await prisma.$transaction(async (tx) => {
    const variants = await tx.variant.findMany({
      where: { id: { in: items.map((i) => i.variantId) }, product: { active: true } },
      include: { product: true },
    });
    const byId = new Map(variants.map((v) => [v.id, v]));
    const lines = items.map((i) => {
      const v = byId.get(i.variantId);
      if (!v) throw new CheckoutError("An item in your cart is no longer available.");
      return { v, quantity: i.quantity };
    });
    for (const { v, quantity } of lines) {
      const res = await tx.variant.updateMany({ where: { id: v.id, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } });
      if (res.count !== 1) throw new CheckoutError(`Sorry, ${v.product.name} (${variantLabel(v)}) doesn't have enough stock left.`);
    }
    const totals = computeTotals(lines.map((l) => ({ unitPriceCents: l.v.priceCents, quantity: l.quantity })), input.discountCode);
    if (input.discountCode && totals.discountError) throw new CheckoutError(totals.discountError);

    const created = await tx.order.create({
      data: {
        number: `TMP-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        customerId: input.customerId ?? null,
        email: customer.email,
        name: customer.name,
        phone: customer.phone || null,
        address1: customer.address1,
        address2: customer.address2 || null,
        city: customer.city,
        state: customer.state,
        zip: customer.zip,
        subtotalCents: totals.subtotalCents,
        discountCents: totals.discountCents,
        shippingCents: totals.shippingCents,
        totalCents: totals.totalCents,
        discountCode: totals.discountCode,
        status: "Pending",
        paymentMethod: getPaymentProvider().id,
        chatSessionId,
        items: {
          create: lines.map(({ v, quantity }) => ({
            productId: v.productId,
            variantId: v.id,
            name: v.product.name,
            variantLabel: variantLabel(v),
            unitPriceCents: v.priceCents,
            quantity,
          })),
        },
        events: { create: { status: "Pending", note: "Order placed" } },
      },
    });
    return tx.order.update({ where: { id: created.id }, data: { number: `${STORE.orderPrefix}-${1000 + created.id}` } });
  }, TX);

  const payment = await getPaymentProvider().charge({ amountCents: order.totalCents, currency: "usd", orderNumber: order.number, email: order.email });
  if (!payment.ok) {
    await updateOrderStatus(order.id, "Cancelled", `Payment failed: ${payment.error}`);
    throw new CheckoutError(payment.error);
  }
  return markOrderPaid(order.id, payment.reference);
}

export async function markOrderPaid(orderId: number, reference: string) {
  return prisma.order.update({
    where: { id: orderId },
    data: { status: "Paid", paymentRef: reference, events: { create: { status: "Paid", note: "Payment received" } } },
  });
}

/** Moves an order along. Cancelling puts the items back into stock once. */
export async function updateOrderStatus(orderId: number, next: OrderStatus, note?: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new Error("Order not found");
    if (!allowedNextStatuses(order.status).includes(next)) {
      throw new Error(`An order that is ${order.status} can't be marked ${next}.`);
    }
    // Only move from the status we read, so two clicks can't restock twice.
    const moved = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: next } });
    if (moved.count !== 1) throw new Error("This order was just changed by someone else. Please reload.");
    if (next === "Cancelled") {
      for (const item of order.items) {
        await tx.variant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
        await tx.stockAdjustment.create({ data: { variantId: item.variantId, delta: item.quantity, reason: `Restocked from cancelled order ${order.number}` } });
      }
    }
    await tx.orderEvent.create({ data: { orderId, status: next, note: note || null } });
    return tx.order.findUniqueOrThrow({ where: { id: orderId } });
  }, TX);
}

export function normalizeOrderNumber(raw: string) {
  const m = raw.trim().match(new RegExp(`^(?:${STORE.orderPrefix})?[\\s\\-#]*(\\d{3,7})$`, "i"));
  return m ? `${STORE.orderPrefix}-${m[1]}` : null;
}

/** Order status for a customer. Needs the order number AND the email used on it. */
export async function lookupOrder(rawNumber: string, rawEmail: string) {
  const number = normalizeOrderNumber(rawNumber);
  const email = rawEmail.trim().toLowerCase();
  if (!number || !email) return null;
  const order = await prisma.order.findUnique({ where: { number }, include: { items: true, events: { orderBy: { createdAt: "asc" } } } });
  if (!order || order.email.toLowerCase() !== email) return null;
  return order;
}
