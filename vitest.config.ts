import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    globalSetup: ["./tests/setup.ts"],
    env: { DATABASE_URL: process.env.TEST_DATABASE_URL || "file:./test.db", SESSION_SECRET: "test-secret" },
    fileParallelism: false,
    testTimeout: 20000,
  },
});
