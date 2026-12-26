import { afterEach, describe, expect, it } from "vitest";
import { saveProduct } from "@/app/admin/actions";
import { GET as resetDemo } from "@/app/api/cron/reset-demo/route";
import { isPostgres } from "@/lib/db";
import { DEMO_REFUSAL, isDemoMode } from "@/lib/demo";
import { allow, readJson } from "@/lib/limit";

const saved = { DEMO_MODE: process.env.DEMO_MODE, CRON_SECRET: process.env.CRON_SECRET };
afterEach(() => {
  process.env.DEMO_MODE = saved.DEMO_MODE ?? "";
  process.env.CRON_SECRET = saved.CRON_SECRET ?? "";
});

describe("public demo safety", () => {
  it("refuses owner-area writes on the server when DEMO_MODE is on", async () => {
    process.env.DEMO_MODE = "1";
    expect(isDemoMode()).toBe(true);
    const res = await saveProduct({ name: "Anything" });
    expect(res).toEqual({ ok: false, error: DEMO_REFUSAL });
    process.env.DEMO_MODE = "";
    expect(isDemoMode()).toBe(false);
  });

  it("protects the daily reset with CRON_SECRET", async () => {
    process.env.CRON_SECRET = "";
    expect((await resetDemo(new Request("http://x/api/cron/reset-demo", { headers: { authorization: "Bearer " } }))).status).toBe(401);
    process.env.CRON_SECRET = "a-long-secret";
    expect((await resetDemo(new Request("http://x/api/cron/reset-demo"))).status).toBe(401);
    expect((await resetDemo(new Request("http://x/api/cron/reset-demo", { headers: { authorization: "Bearer wrong-secret" } }))).status).toBe(401);
  });
});

describe("heavy-use limits", () => {
  it("rate-limits per visitor", () => {
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 5; i++) expect(allow(key, 5, 60_000)).toBe(true);
    expect(allow(key, 5, 60_000)).toBe(false);
    expect(allow(key, 5, 60_000, Date.now() + 61_000)).toBe(true);
  });

  it("refuses oversized request bodies", async () => {
    const big = new Request("http://x", { method: "POST", body: JSON.stringify({ message: "a".repeat(20_000) }) });
    expect(await readJson(big)).toBeNull();
    const ok = new Request("http://x", { method: "POST", body: JSON.stringify({ message: "yoga mat" }) });
    expect(await readJson(ok)).toEqual({ message: "yoga mat" });
  });

  it("knows which database it runs on", () => {
    expect(isPostgres("postgresql://u:p@host/db")).toBe(true);
    expect(isPostgres("postgres://u:p@host/db")).toBe(true);
    expect(isPostgres("file:./dev.db")).toBe(false);
  });
});
