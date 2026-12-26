import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { allow, ipFrom, LIMITS, readJson } from "@/lib/limit";
import { cartSchema, quoteCart } from "@/lib/orders";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ items: cartSchema, code: z.string().max(30).nullish() });

export async function POST(req: NextRequest) {
  if (!allow(`quote:${ipFrom(req.headers, req.ip)}`, LIMITS.quotePerMinute())) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment." }, { status: 429 });
  }
  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: "Invalid cart" }, { status: 400 });
  return NextResponse.json(await quoteCart(parsed.data.items, parsed.data.code));
}
