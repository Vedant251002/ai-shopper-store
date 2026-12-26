// Fresh test database with the demo data. SQLite by default; set
// TEST_DATABASE_URL to a Postgres URL (see `npm run test:pg`) to run the same
// tests against Postgres.
import { execSync } from "node:child_process";

export default function setup() {
  const env: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL || "file:./test.db" };
  delete env.DATABASE_URL_UNPOOLED;
  execSync("node scripts/prepare-db.mjs --push --force-reset", { env, stdio: "ignore" });
  execSync("npx tsx prisma/seed.ts", { env, stdio: "ignore" });
}
