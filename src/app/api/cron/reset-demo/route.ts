// Daily fresh demo data. Vercel Cron calls this once a day (see vercel.json)
// with "Authorization: Bearer <CRON_SECRET>". Without CRON_SECRET set, the
// endpoint refuses every request.
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { seedDemoData } from "@/lib/seed";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(header: string | null) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function reset(req: Request) {
  if (!process.env.CRON_SECRET) return NextResponse.json({ error: "CRON_SECRET is not set, so the reset is switched off." }, { status: 401 });
  if (!authorized(req.headers.get("authorization"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await seedDemoData(prisma);
  return NextResponse.json({ ok: true, ...result });
}

export const GET = reset;
export const POST = reset;
