import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { getCurrentCustomer } from "@/lib/auth";
import { cartSchema, CheckoutError, createOrder } from "@/lib/orders";
import { orderToken } from "@/lib/session";

const bodySchema = z.object({
  items: cartSchema,
  customer: z.record(z.string(), z.unknown()),
  discountCode: z.string().max(30).nullish(),
  chatSessionId: z.string().max(40).nullish(),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Something was wrong with the order. Please reload and try again." }, { status: 400 });
  const me = await getCurrentCustomer();
  try {
    const order = await createOrder({
      items: parsed.data.items,
      // Validated inside createOrder.
      customer: parsed.data.customer as never,
      discountCode: parsed.data.discountCode || null,
      customerId: me?.id ?? null,
      chatSessionId: parsed.data.chatSessionId ?? null,
    });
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
