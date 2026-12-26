import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { createOrder, lookupOrder, quoteCart, updateOrderStatus, CheckoutError } from "@/lib/orders";
import { computeTotals } from "@/lib/pricing";
import { createSessionValue, readSessionValue, orderToken, checkOrderToken } from "@/lib/session";

const customer = { email: "Test.Buyer@Example.com", name: "Test Buyer", address1: "12 Trail Rd", city: "Denver", state: "CO", zip: "80202" };

async function variantOf(slug: string, size: string, color: string) {
  return prisma.variant.findFirstOrThrow({ where: { product: { slug }, size, color } });
}

describe("server-side totals and discount codes", () => {
  it("adds shipping under $50 and ships free from $50", () => {
    const small = computeTotals([{ unitPriceCents: 2400, quantity: 1 }]);
    expect(small).toMatchObject({ subtotalCents: 2400, shippingCents: 595, totalCents: 2995, freeShippingRemainingCents: 2600 });
    const big = computeTotals([{ unitPriceCents: 2900, quantity: 2 }]);
    expect(big).toMatchObject({ subtotalCents: 5800, shippingCents: 0, totalCents: 5800 });
  });

  it("applies WELCOME10, SAVE5 and FREESHIP correctly", () => {
    expect(computeTotals([{ unitPriceCents: 3400, quantity: 1 }], "welcome10")).toMatchObject({ discountCents: 340, shippingCents: 595, totalCents: 3655, discountCode: "WELCOME10" });
    // 10% off can drop an order below the free-shipping line.
    expect(computeTotals([{ unitPriceCents: 5200, quantity: 1 }], "WELCOME10")).toMatchObject({ discountCents: 520, shippingCents: 595 });
    expect(computeTotals([{ unitPriceCents: 3000, quantity: 1 }], "SAVE5").discountError).toMatch(/at least \$40/);
    expect(computeTotals([{ unitPriceCents: 4400, quantity: 1 }], "SAVE5")).toMatchObject({ discountCents: 500, totalCents: 4495 });
    expect(computeTotals([{ unitPriceCents: 900, quantity: 1 }], "FREESHIP")).toMatchObject({ shippingCents: 0, totalCents: 900 });
    expect(computeTotals([{ unitPriceCents: 900, quantity: 1 }], "FAKE50")).toMatchObject({ discountError: "That code isn't valid.", discountCents: 0 });
  });

  it("refuses negative or fractional amounts", () => {
    expect(() => computeTotals([{ unitPriceCents: -100, quantity: 1 }])).toThrow();
    expect(() => computeTotals([{ unitPriceCents: 100, quantity: 0 }])).toThrow();
  });
});

describe("checkout", () => {
  it("prices the order from the database, ignoring anything the browser sends", async () => {
    const v = await variantOf("summit-insulated-water-bottle", "750 ml", "Glacier White");
    const tampered = [{ variantId: v.id, quantity: 2, priceCents: 1 } as unknown as { variantId: number; quantity: number }];
    const quote = await quoteCart(tampered, null);
    expect(quote.lines[0].unitPriceCents).toBe(v.priceCents);
    const order = await createOrder({ items: tampered, customer });
    expect(order.status).toBe("Paid");
    expect(order.number).toMatch(/^FW-\d+$/);
    expect(order.subtotalCents).toBe(v.priceCents * 2);
    expect(order.totalCents).toBe(computeTotals([{ unitPriceCents: v.priceCents, quantity: 2 }]).totalCents);
    expect(order.email).toBe("test.buyer@example.com");
    expect(order.paymentRef).toMatch(/^DEMO-/);
  });

  it("decrements stock, and rolls everything back when one item is short", async () => {
    const a = await variantOf("everyday-organic-cotton-tee", "M", "Black");
    const b = await variantOf("lumio-16-creator-laptop", "2 TB", "Graphite");
    await createOrder({ items: [{ variantId: a.id, quantity: 3 }], customer, discountCode: "WELCOME10" });
    expect((await prisma.variant.findUniqueOrThrow({ where: { id: a.id } })).stock).toBe(a.stock - 3);

    const before = await prisma.order.count();
    await expect(createOrder({ items: [{ variantId: a.id, quantity: 1 }, { variantId: b.id, quantity: b.stock + 1 }], customer })).rejects.toBeInstanceOf(CheckoutError);
    expect((await prisma.variant.findUniqueOrThrow({ where: { id: a.id } })).stock).toBe(a.stock - 3);
    expect((await prisma.variant.findUniqueOrThrow({ where: { id: b.id } })).stock).toBe(b.stock);
    expect(await prisma.order.count()).toBe(before);
  });

  it("rejects an invalid discount code and an invalid address", async () => {
    const v = await variantOf("everyday-non-stick-frying-pan", "10 inch", "Sage Green");
    await expect(createOrder({ items: [{ variantId: v.id, quantity: 1 }], customer, discountCode: "NOPE" })).rejects.toThrow(/isn't valid/);
    await expect(createOrder({ items: [{ variantId: v.id, quantity: 1 }], customer: { ...customer, zip: "abc" } })).rejects.toThrow();
    expect((await prisma.variant.findUniqueOrThrow({ where: { id: v.id } })).stock).toBe(v.stock);
  });
});

describe("order status changes", () => {
  it("restocks exactly once when an order is cancelled", async () => {
    const v = await variantOf("aurora-lite-wireless-headphones", "One size", "Black");
    const order = await createOrder({ items: [{ variantId: v.id, quantity: 2 }], customer });
    expect((await prisma.variant.findUniqueOrThrow({ where: { id: v.id } })).stock).toBe(v.stock - 2);
    await updateOrderStatus(order.id, "Packed");
    await updateOrderStatus(order.id, "Cancelled", "Customer changed their mind");
    expect((await prisma.variant.findUniqueOrThrow({ where: { id: v.id } })).stock).toBe(v.stock);
    await expect(updateOrderStatus(order.id, "Cancelled")).rejects.toThrow();
    expect((await prisma.variant.findUniqueOrThrow({ where: { id: v.id } })).stock).toBe(v.stock);
  });

  it("only allows the normal order flow", async () => {
    const v = await variantOf("brickworks-500-piece-building-set", "One size", "Classic Mix");
    const order = await createOrder({ items: [{ variantId: v.id, quantity: 1 }], customer });
    await expect(updateOrderStatus(order.id, "Delivered")).rejects.toThrow(/can't be marked/);
    await updateOrderStatus(order.id, "Packed");
    await updateOrderStatus(order.id, "Shipped");
    await updateOrderStatus(order.id, "Delivered");
    await expect(updateOrderStatus(order.id, "Cancelled")).rejects.toThrow();
  });
});

describe("privacy", () => {
  it("looks up an order only with the matching email", async () => {
    expect(await lookupOrder("FW-1042", "alex@example.com")).not.toBeNull();
    expect(await lookupOrder("fw1042", "  ALEX@EXAMPLE.COM ")).not.toBeNull();
    expect(await lookupOrder("FW-1042", "someone@else.com")).toBeNull();
    expect(await lookupOrder("FW-1042", "")).toBeNull();
    expect(await lookupOrder("not-a-number", "alex@example.com")).toBeNull();
  });

  it("signs sessions and order links so they can't be forged", () => {
    const value = createSessionValue(7);
    expect(readSessionValue(value)).toBe(7);
    expect(readSessionValue(value.replace(/^7\./, "8."))).toBeNull();
    expect(readSessionValue(createSessionValue(7, Date.now() - 40 * 86400000))).toBeNull();
    expect(checkOrderToken("FW-1042", orderToken("FW-1042"))).toBe(true);
    expect(checkOrderToken("FW-1043", orderToken("FW-1042"))).toBe(false);
  });
});
