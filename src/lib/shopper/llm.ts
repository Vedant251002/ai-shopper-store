// Optional: lets an OpenAI-compatible model reword the engine's answer.
// The model only sees the products the engine already chose, and its text is
// thrown away if it mentions a price or a product that isn't in that list.
import { STORE } from "../catalog-config";
import type { CatalogProduct, ShopperReply } from "./engine";

const PRICE_RE = /\$(\d[\d,]*(?:\.\d{2})?)/g;
const plain = (s: string) => s.replace(/,/g, "");

export function llmConfigured() {
  return !!process.env.AI_API_KEY;
}

/** True when the text only names allowed products and prices. */
export function wordingIsSafe(text: string, reply: ShopperReply, catalog: CatalogProduct[]) {
  const allowedIds = new Set(reply.cards.map((c) => c.productId));
  const allowedPrices = new Set<string>();
  for (const c of reply.cards) {
    const d = c.priceCents / 100;
    allowedPrices.add(String(d));
    allowedPrices.add(d.toFixed(2));
  }
  for (const m of reply.reply.matchAll(PRICE_RE)) allowedPrices.add(plain(m[1]));
  for (const m of text.matchAll(PRICE_RE)) if (!allowedPrices.has(plain(m[1]))) return false;
  const lower = text.toLowerCase();
  for (const p of catalog) {
    if (allowedIds.has(p.id)) continue;
    if (reply.reply.toLowerCase().includes(p.shortName.toLowerCase())) continue;
    if (new RegExp(`\\b${p.shortName.toLowerCase().replace(/[^a-z0-9 ]/g, "")}\\b`).test(lower)) return false;
  }
  return text.length > 0 && text.length < 900;
}

export async function polishReply(message: string, reply: ShopperReply, catalog: CatalogProduct[]): Promise<string> {
  if (!llmConfigured() || !["recommend", "followup", "compare", "no_match"].includes(reply.intent)) return reply.reply;
  const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const facts = reply.cards.map((c) => `- ${c.name} (${c.variantLabel}), $${(c.priceCents / 100).toFixed(2)}: ${c.reason}`).join("\n");
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AI_API_KEY}` },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-4o-mini",
        temperature: 0.4,
        max_tokens: 180,
        messages: [
          {
            role: "system",
            content:
              `You are the friendly shopping assistant of ${STORE.name}. Rewrite the draft answer in 2-3 warm, natural sentences. Only mention the products and prices listed. Never invent products, prices, discounts or specs. No markdown.`,
          },
          { role: "user", content: `Customer said: ${message}\n\nProducts chosen:\n${facts || "(none)"}\n\nDraft answer: ${reply.reply}` },
        ],
      }),
    });
    if (!res.ok) return reply.reply;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content?.trim() ?? "";
    return wordingIsSafe(text, reply, catalog) ? text : reply.reply;
  } catch {
    return reply.reply;
  }
}
