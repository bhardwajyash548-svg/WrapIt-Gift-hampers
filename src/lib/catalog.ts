import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";

export type HamperFilters = {
  q?: string;
  category?: string;
  occasion?: string;
  min?: number;
  max?: number;
  sort?: "featured" | "price-asc" | "price-desc" | "rating" | "newest";
};

function num(v: unknown): number | undefined {
  const n = typeof v === "string" ? Number.parseInt(v, 10) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function parseFilters(sp: Record<string, string | string[] | undefined>): HamperFilters {
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim().slice(0, 80) : undefined) || undefined;
  const sort = s("sort");
  return {
    q: s("q"),
    category: s("category"),
    occasion: s("occasion"),
    min: num(sp.min),
    max: num(sp.max),
    sort: (["featured", "price-asc", "price-desc", "rating", "newest"] as const).find((x) => x === sort) ?? "featured",
  };
}

export async function listHampers(f: HamperFilters) {
  const where: Prisma.HamperWhereInput = { isActive: true };
  if (f.q) {
    const contains = { contains: f.q, mode: "insensitive" as const };
    where.OR = [
      { name: contains },
      { tagline: contains },
      { description: contains },
      { category: contains },
      { items: { some: { item: { name: contains } } } },
    ];
  }
  if (f.category) where.category = f.category;
  if (f.occasion) where.occasions = { has: f.occasion };
  if (f.min !== undefined || f.max !== undefined) where.price = { gte: f.min, lte: f.max };

  const orderBy: Prisma.HamperOrderByWithRelationInput[] =
    f.sort === "price-asc" ? [{ price: "asc" }]
    : f.sort === "price-desc" ? [{ price: "desc" }]
    : f.sort === "rating" ? [{ ratingAvg: "desc" }, { ratingCount: "desc" }]
    : f.sort === "newest" ? [{ createdAt: "desc" }]
    : [{ featured: "desc" }, { ratingCount: "desc" }, { createdAt: "asc" }];

  return db.hamper.findMany({
    where,
    orderBy,
    select: {
      id: true, slug: true, name: true, tagline: true, price: true, imageUrl: true, category: true,
      ratingAvg: true, ratingCount: true, _count: { select: { items: true } },
    },
  });
}

export type HamperCardData = Awaited<ReturnType<typeof listHampers>>[number];
