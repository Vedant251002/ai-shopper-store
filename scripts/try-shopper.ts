// Ask the AI shopper questions from the command line, one conversation:
//   npx tsx scripts/try-shopper.ts "hiking bottle under $35" "cheaper"
import { loadCatalog } from "../src/lib/catalog";
import { respond } from "../src/lib/shopper/engine";
import { lookupOrder } from "../src/lib/orders";

(async () => {
  const cat = await loadCatalog();
  let ctx: unknown = {};
  for (const q of process.argv.slice(2)) {
    const r = await respond(q, ctx, cat, {
      lookupOrder: async (n, e) => {
        const o = await lookupOrder(n, e);
        return o && { number: o.number, status: o.status, createdAt: o.createdAt, updatedAt: o.updatedAt, totalCents: o.totalCents, itemCount: o.items.length, items: o.items.map((i) => i.name) };
      },
    });
    ctx = r.context;
    console.log(`\n> ${q}\n[${r.intent}${r.answered ? "" : " UNANSWERED"}] ${r.reply}`);
    for (const c of r.cards) console.log(`   - ${c.name} (${c.variantLabel}) $${c.priceCents / 100}: ${c.reason}`);
    if (r.compare) for (const row of r.compare.rows) console.log(`   | ${row.label}: ${row.values.join(" | ")} best=${row.best}`);
    console.log(`   chips: ${r.chips.join(" / ")}`);
  }
})();
