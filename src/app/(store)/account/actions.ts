"use server";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { allow } from "@/lib/limit";
import { createSessionValue, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") ? n : "/account";
}

function startSession(customerId: number) {
  cookies().set(SESSION_COOKIE, createSessionValue(customerId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

const signUpSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(80),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(100),
});

export async function signUp(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(`/account/signup?error=${encodeURIComponent(parsed.error.issues[0].message)}&next=${encodeURIComponent(next)}`);
  const { name, email, password } = parsed.data;
  const existing = await prisma.customer.findUnique({ where: { email } });
  if (existing?.passwordHash) redirect(`/account/signin?error=${encodeURIComponent("You already have an account. Please sign in.")}&next=${encodeURIComponent(next)}`);
  const passwordHash = await bcrypt.hash(password, 10);
  // A guest who ordered before keeps their order history.
  const customer = existing
    ? await prisma.customer.update({ where: { id: existing.id }, data: { name, passwordHash } })
    : await prisma.customer.create({ data: { name, email, passwordHash } });
  await prisma.order.updateMany({ where: { email, customerId: null }, data: { customerId: customer.id } });
  startSession(customer.id);
  redirect(next);
}

export async function signIn(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fail = (msg: string) => redirect(`/account/signin?error=${encodeURIComponent(msg)}&next=${encodeURIComponent(next)}`);
  if (!allow(`signin:${email}`, 8, 10 * 60_000)) fail("Too many attempts. Please wait a few minutes.");
  const customer = await prisma.customer.findUnique({ where: { email } });
  if (!customer?.passwordHash || !(await bcrypt.compare(password, customer.passwordHash))) fail("That email and password don't match.");
  startSession(customer!.id);
  redirect(next);
}

export async function signOut() {
  cookies().delete(SESSION_COOKIE);
  redirect("/");
}
