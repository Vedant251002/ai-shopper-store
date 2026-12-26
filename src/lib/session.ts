import { createHmac, timingSafeEqual } from "node:crypto";

const DEV_SECRET = "trailhead-dev-secret-change-me";
export const SESSION_COOKIE = "tb_session";
const MAX_AGE_S = 60 * 60 * 24 * 30;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    console.warn("SESSION_SECRET is not set; using the development fallback.");
  }
  return DEV_SECRET;
}

export function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function createSessionValue(customerId: number, now = Date.now()) {
  const exp = Math.floor(now / 1000) + MAX_AGE_S;
  const body = `${customerId}.${exp}`;
  return `${body}.${sign(body)}`;
}

export function readSessionValue(value: string | undefined, now = Date.now()): number | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  if (!safeEqual(sig, sign(`${id}.${exp}`))) return null;
  if (Number(exp) * 1000 < now) return null;
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export const SESSION_MAX_AGE = MAX_AGE_S;

/** A short token that lets the buyer open their own confirmation page. */
export function orderToken(orderNumber: string) {
  return sign(`order:${orderNumber}`).slice(0, 22);
}

export function checkOrderToken(orderNumber: string, token: string | undefined | null) {
  return !!token && safeEqual(token, orderToken(orderNumber));
}
