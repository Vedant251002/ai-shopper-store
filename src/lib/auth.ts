import { cookies } from "next/headers";
import { prisma } from "./db";
import { readSessionValue, SESSION_COOKIE } from "./session";

export async function getCurrentCustomer() {
  const id = readSessionValue(cookies().get(SESSION_COOKIE)?.value);
  if (!id) return null;
  return prisma.customer.findUnique({ where: { id }, select: { id: true, email: true, name: true } });
}
