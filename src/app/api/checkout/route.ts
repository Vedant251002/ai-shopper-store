import { NextResponse, type NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { getCurrentCustomer } from "@/lib/auth";
import { allow, ipFrom, LIMITS, readJson, record, under } from "@/lib/limit";
import { cartSchema, CheckoutError, createOrder } from "@/lib/orders";
import { orderToken } from "@/lib/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  items: cartSchema,
  // Each field is validated (with length limits) by customerSchema in createOrder.
  customer: z.record(z.string().max(20), z.string().max(200)),
  discountCode: z.string().max(30).nullish(),
  chatSessionId: z.string().max(40).nullish(),
});

export async function POST(req: NextRequest) {
  const ip = ipFrom(req.headers, req.ip);
  if (!allow(`checkout:${ip}`, LIMITS.checkoutPerMinute())) {
    return NextResponse.json({ error: "Too many attempts. Please wait a minute and try again." }, { status: 429 });
  }
  // Caps how many orders one visitor can create per hour.
  if (!under(`orders:${ip}`, LIMITS.ordersPerHour(), 3_600_000)) {
    return NextResponse.json({ error: "You've placed several orders in the last hour. Please try again later." }, { status: 429 });
  }
  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: "Something was wrong with the order. Please reload and try again." }, { status: 400 });
  const me = await getCurrentCustomer();
  try {
    const order = await createOrder({
      items: parsed.data.items,
      customer: parsed.data.customer as never,
      discountCode: parsed.data.discountCode || null,
      customerId: me?.id ?? null,
      chatSessionId: parsed.data.chatSessionId ?? null,
    });
    record(`orders:${ip}`);
    return NextResponse.json({ number: order.number, token: orderToken(order.number) });
  } catch (e) {
    if (e instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of e.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
      return NextResponse.json({ error: "Please check the highlighted fields.", fields }, { status: 400 });
    }
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.message }, { status: 409 });
    console.error(e);
    return NextResponse.json({ error: "We couldn't place your order. Please try again." }, { status: 500 });
  }
}
