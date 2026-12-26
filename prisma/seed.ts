// `npm run db:seed`: wipes the database and loads the demo data (see src/lib/seed.ts).
import { PrismaClient } from "@prisma/client";
import { seedDemoData } from "../src/lib/seed";

const prisma = new PrismaClient();

seedDemoData(prisma, { log: true })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
