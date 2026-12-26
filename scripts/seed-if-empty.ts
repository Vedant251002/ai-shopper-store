// Used by the Vercel build: loads the demo data only when the database has no
// products yet, so a redeploy never wipes live demo data. The daily
// /api/cron/reset-demo job keeps the data fresh.
import { PrismaClient } from "@prisma/client";
import { seedDemoData } from "../src/lib/seed";

const prisma = new PrismaClient();

async function main() {
  const count = await prisma.product.count();
  if (count > 0) {
    console.log(`Database already has ${count} products; skipping the demo seed.`);
    return;
  }
  await seedDemoData(prisma, { log: true });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
