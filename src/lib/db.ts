import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    // Don't crash at import time (e.g. during `next build`); queries will fail loudly instead.
    console.warn("[db] DATABASE_URL is not set — database queries will fail.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: connectionString ?? "postgresql://unset@localhost:1/unset" }) });
}

const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

export const db = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
