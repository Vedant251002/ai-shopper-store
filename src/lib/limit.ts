// Small in-memory limits so one visitor (or a bot) can't flood the store.
//
// Note: these counters live in the memory of one server instance. On Vercel
// each instance has its own counters and they reset when an instance is
// recycled, so they stop floods rather than enforce exact numbers. Use a
// shared store such as Redis if exact limits matter. Nothing in the store's
// correctness depends on them.
import { headers } from "next/headers";
import { isDemoMode } from "./demo";

const hits = new Map<string, number[]>();
let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [k, times] of hits) {
    const recent = times.filter((t) => now - t < 3_600_000);
    if (recent.length) hits.set(k, recent);
    else hits.delete(k);
  }
}

/** True if this key has made fewer than `max` calls in the last `windowMs`, and records the call. */
export function allow(key: string, max = 20, windowMs = 60_000, now = Date.now()) {
  sweep(now);
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

/** True if the key is still under its limit, without recording a call. */
export function under(key: string, max: number, windowMs: number, now = Date.now()) {
  return (hits.get(key) ?? []).filter((t) => now - t < windowMs).length < max;
}

/** Records one call for the key (use with `under`). */
export function record(key: string, now = Date.now()) {
  hits.set(key, [...(hits.get(key) ?? []), now]);
}

/**
 * Per-visitor limits. Rows a single visitor can create per hour are capped,
 * and tighter in the public demo.
 */
export const LIMITS = {
  assistantPerMinute: () => 30,
  assistantPerHour: () => (isDemoMode() ? 150 : 600),
  quotePerMinute: () => 90,
  ordersPerHour: () => (isDemoMode() ? 10 : 30),
  checkoutPerMinute: () => 6,
  signupsPerHour: () => (isDemoMode() ? 5 : 20),
  signinsPerTenMinutes: () => 20,
  orderLookupsPerMinute: () => 8,
};

/** Largest JSON body accepted by the store's API routes. */
export const MAX_BODY_BYTES = 16 * 1024;

export function ipFrom(h: Headers, fallback?: string | null) {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || fallback || "local";
}

/** The visitor's IP inside a server action. */
export function currentIp() {
  return ipFrom(headers());
}

/** Reads a JSON body, refusing anything larger than MAX_BODY_BYTES. */
export async function readJson(req: Request): Promise<unknown> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return null;
  const text = await req.text().catch(() => "");
  if (!text || text.length > MAX_BODY_BYTES) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
