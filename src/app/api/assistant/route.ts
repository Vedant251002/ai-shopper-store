import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { loadCatalog } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { allow, ipFrom, LIMITS, readJson } from "@/lib/limit";
import { lookupOrder } from "@/lib/orders";
import { respond } from "@/lib/shopper/engine";
import { polishReply } from "@/lib/shopper/llm";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  message: z.string().trim().min(1).max(500),
  sessionId: z.string().max(40).nullish(),
  // Checked again in detail by the engine; capped here by the body size limit.
  context: z.unknown().optional(),
});

export async function POST(req: NextRequest) {
  const ip = ipFrom(req.headers, req.ip);
  if (!allow(`assistant:${ip}`, LIMITS.assistantPerMinute()) || !allow(`assistant-hour:${ip}`, LIMITS.assistantPerHour(), 3_600_000)) {
    return NextResponse.json({ error: "You're sending messages very quickly. Please wait a moment and try again." }, { status: 429 });
  }
  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: "Please type a message of up to 500 characters." }, { status: 400 });
  const { message, context } = parsed.data;

  let sessionId = parsed.data.sessionId ?? null;
  if (sessionId && !(await prisma.chatSession.findUnique({ where: { id: sessionId }, select: { id: true } }))) sessionId = null;
  if (!sessionId) sessionId = (await prisma.chatSession.create({ data: {} })).id;

  const catalog = await loadCatalog();
  const result = await respond(message, context, catalog, {
    lookupOrder: async (number, email) => {
      if (!allow(`order-lookup:${ip}`, LIMITS.orderLookupsPerMinute())) return null;
      const o = await lookupOrder(number, email);
      return o && { number: o.number, status: o.status, createdAt: o.createdAt, updatedAt: o.updatedAt, totalCents: o.totalCents, itemCount: o.items.length, items: o.items.map((i) => `${i.quantity} × ${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ""}`) };
    },
  });
  // Only rewords when AI_API_KEY is set; otherwise no outside service is called.
  const reply = await polishReply(message, result, catalog);

  // Order lookups are logged without the email address.
  const loggedUser = result.intent === "order" ? message.replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, "[email]") : message;
  await prisma.chatMessage.createMany({
    data: [
      { sessionId, role: "user", text: loggedUser, intent: result.intent, answered: result.answered },
      { sessionId, role: "assistant", text: reply, intent: result.intent, answered: result.answered, productIds: result.cards.map((c) => c.productId).join(",") },
    ],
  });

  return NextResponse.json({
    sessionId,
    reply,
    cards: result.cards,
    chips: result.chips,
    compare: result.compare,
    order: result.order && { number: result.order.number, status: result.order.status, totalCents: result.order.totalCents, items: result.order.items },
    context: result.context,
  });
}
