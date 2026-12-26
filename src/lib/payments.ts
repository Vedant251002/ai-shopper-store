// Payment providers. The store ships with a demo provider that takes no real
// payment and never asks for card details. To accept real payments, add a
// provider here (for example Stripe Checkout using STRIPE_SECRET_KEY from the
// environment), set PAYMENT_PROVIDER to its id, and handle the provider's
// confirmation webhook by calling markOrderPaid() in src/lib/orders.ts.

export interface ChargeRequest {
  amountCents: number;
  currency: "usd";
  orderNumber: string;
  email: string;
}

export type ChargeResult = { ok: true; reference: string } | { ok: false; error: string };

export interface PaymentProvider {
  id: string;
  label: string;
  isDemo: boolean;
  charge(req: ChargeRequest): Promise<ChargeResult>;
}

export const demoProvider: PaymentProvider = {
  id: "demo",
  label: "Demo payment — no real card is charged",
  isDemo: true,
  async charge(req) {
    if (req.amountCents <= 0) return { ok: false, error: "Nothing to pay." };
    return { ok: true, reference: `DEMO-${req.orderNumber}-${Date.now().toString(36).toUpperCase()}` };
  },
};

// Placeholder for a real provider. It is never selected unless
// PAYMENT_PROVIDER=stripe, and it refuses until it has been implemented.
export const stripeProvider: PaymentProvider = {
  id: "stripe",
  label: "Card payment (Stripe Checkout)",
  isDemo: false,
  async charge() {
    if (!process.env.STRIPE_SECRET_KEY) return { ok: false, error: "Card payments are not set up yet." };
    return { ok: false, error: "Stripe Checkout has not been connected in this demo." };
  },
};

export function getPaymentProvider(): PaymentProvider {
  return process.env.PAYMENT_PROVIDER === "stripe" ? stripeProvider : demoProvider;
}
