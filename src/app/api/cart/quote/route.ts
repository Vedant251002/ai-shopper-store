import { NextResponse } from "next/server";
import { z } from "zod";
import { cartSchema, quoteCart } from "@/lib/orders";

const bodySchema = z.object({ items: cartSchema, code: z.string().max(30).nullish() });

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid cart" }, { status: 400 });
  return NextResponse.json(await quoteCart(parsed.data.items, parsed.data.code));
}
