// Order totals and discount codes. This runs on the server only: the browser
// sends variant ids and quantities, never prices.

export const FREE_SHIPPING_THRESHOLD_CENTS = 5000;
export const STANDARD_SHIPPING_CENTS = 595;

export interface DiscountCode {
  code: string;
  label: string;
  kind: "percent" | "fixed" | "shipping";
  value: number; // percent, or cents for fixed
  minSubtotalCents?: number;
}

export const DISCOUNT_CODES: DiscountCode[] = [
  { code: "WELCOME10", label: "10% off your order", kind: "percent", value: 10 },
  { code: "TRAIL5", label: "$5 off orders over $40", kind: "fixed", value: 500, minSubtotalCents: 4000 },
  { code: "FREESHIP", label: "Free shipping on any order", kind: "shipping", value: 0 },
];

export interface PricedLine {
  unitPriceCents: number;
  quantity: number;
}

export interface Totals {
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  discountCode: string | null;
  discountLabel: string | null;
  discountError: string | null;
  freeShippingRemainingCents: number;
}

export function findDiscount(code: string | null | undefined) {
  if (!code) return null;
  const clean = code.trim().toUpperCase();
  return DISCOUNT_CODES.find((d) => d.code === clean) ?? null;
}

export function computeTotals(lines: PricedLine[], code?: string | null): Totals {
  for (const l of lines) {
    if (!Number.isInteger(l.unitPriceCents) || l.unitPriceCents < 0) throw new Error("Invalid price");
    if (!Number.isInteger(l.quantity) || l.quantity < 1) throw new Error("Invalid quantity");
  }
  const subtotalCents = lines.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0);
  let discountCents = 0;
  let discountError: string | null = null;
  let applied: DiscountCode | null = null;
  let freeShip = false;

  if (code && code.trim()) {
    const d = findDiscount(code);
    if (!d) discountError = "That code isn't valid.";
    else if (d.minSubtotalCents && subtotalCents < d.minSubtotalCents) discountError = `This code needs an order of at least $${d.minSubtotalCents / 100}.`;
    else {
      applied = d;
      if (d.kind === "percent") discountCents = Math.round((subtotalCents * d.value) / 100);
      else if (d.kind === "fixed") discountCents = Math.min(d.value, subtotalCents);
      else freeShip = true;
    }
  }

  const afterDiscount = subtotalCents - discountCents;
  const qualifiesFree = afterDiscount >= FREE_SHIPPING_THRESHOLD_CENTS;
  const shippingCents = subtotalCents === 0 || freeShip || qualifiesFree ? 0 : STANDARD_SHIPPING_CENTS;
  return {
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents: afterDiscount + shippingCents,
    discountCode: applied?.code ?? null,
    discountLabel: applied?.label ?? null,
    discountError,
    freeShippingRemainingCents: qualifiesFree || freeShip ? 0 : Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - afterDiscount),
  };
}
