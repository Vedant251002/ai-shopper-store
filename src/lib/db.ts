import { PrismaClient } from "@prisma/client";

// One Prisma client per server instance (and one across hot reloads in development).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

globalForPrisma.prisma = prisma;

/** True when the store runs on Postgres (e.g. Neon on Vercel) instead of the local SQLite file. */
export function isPostgres(url = process.env.DATABASE_URL ?? "") {
  return /^postgres(ql)?:\/\//i.test(url);
}

/**
 * A case-insensitive "contains" filter. SQLite's LIKE already ignores case for
 * plain letters; Postgres needs mode "insensitive", which the SQLite client
 * doesn't know about, hence the cast.
 */
export function textContains(value: string) {
  return (isPostgres() ? { contains: value, mode: "insensitive" } : { contains: value }) as { contains: string };
}
