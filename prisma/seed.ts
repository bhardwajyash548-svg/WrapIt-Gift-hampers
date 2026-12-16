import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { unsplash } from "../src/lib/rules";
import { boxTypes, hampers, items, sampleReviews } from "./catalog";

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

// Demo credentials (documented in README). Override via env for any shared deployment.
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@wrapit.test";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "WrapItAdmin#2026";
const USER_EMAIL = process.env.SEED_USER_EMAIL ?? "user@wrapit.test";
const USER_PASSWORD = process.env.SEED_USER_PASSWORD ?? "WrapItUser#2026";

async function main() {
  console.log("Seeding WrapIt…");

  const admin = await db.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { role: "ADMIN" },
    create: { email: ADMIN_EMAIL, name: "WrapIt Admin", role: "ADMIN", passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12) },
  });
  const user = await db.user.upsert({
    where: { email: USER_EMAIL },
    update: {},
    create: { email: USER_EMAIL, name: "Aanya Sharma", role: "USER", passwordHash: await bcrypt.hash(USER_PASSWORD, 12) },
  });

  // Reviewer accounts with random, unpublished passwords (cannot be logged into).
  const reviewerNames = ["Meera K.", "Rohan D.", "Priya S.", "Kabir M."];
  const reviewers = [];
  for (const [i, name] of reviewerNames.entries()) {
    reviewers.push(
      await db.user.upsert({
        where: { email: `reviewer${i + 1}@wrapit.test` },
        update: {},
        create: { email: `reviewer${i + 1}@wrapit.test`, name, passwordHash: await bcrypt.hash(randomBytes(24).toString("hex"), 10) },
      }),
    );
  }

  for (const b of boxTypes) {
    await db.boxType.upsert({ where: { slug: b.slug }, update: { ...b }, create: { ...b } });
  }

  const itemIds = new Map<string, string>();
  for (const it of items) {
    const { photo, ...rest } = it;
    const data = { ...rest, imageUrl: unsplash(photo, 800) };
    const row = await db.item.upsert({ where: { slug: it.slug }, update: data, create: data });
    itemIds.set(it.slug, row.id);
  }

  for (const h of hampers) {
    const { photo, items: included, ...rest } = h;
    const data = { ...rest, featured: rest.featured ?? false, imageUrl: unsplash(photo) };
    const row = await db.hamper.upsert({ where: { slug: h.slug }, update: data, create: data });
    await db.hamperItem.deleteMany({ where: { hamperId: row.id } });
    await db.hamperItem.createMany({
      data: included.map((slug) => {
        const itemId = itemIds.get(slug);
        if (!itemId) throw new Error(`Unknown item ${slug} in hamper ${h.slug}`);
        return { hamperId: row.id, itemId };
      }),
    });
  }

  for (const r of sampleReviews) {
    const hamper = await db.hamper.findUniqueOrThrow({ where: { slug: r.hamper } });
    const reviewer = reviewers[r.reviewer]!;
    await db.review.upsert({
      where: { userId_hamperId: { userId: reviewer.id, hamperId: hamper.id } },
      update: { rating: r.rating, body: r.body },
      create: { userId: reviewer.id, hamperId: hamper.id, rating: r.rating, body: r.body },
    });
  }

  // Denormalised rating aggregates
  const agg = await db.review.groupBy({ by: ["hamperId"], _avg: { rating: true }, _count: { _all: true } });
  for (const a of agg) {
    await db.hamper.update({ where: { id: a.hamperId }, data: { ratingAvg: a._avg.rating ?? 0, ratingCount: a._count._all } });
  }

  // Demo occasion reminders for the USER account (relative to today so some are always "upcoming").
  if ((await db.reminder.count({ where: { userId: user.id } })) === 0) {
    const inDays = (n: number) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() + n);
      return new Date(Date.UTC(d.getUTCFullYear() - 30, d.getUTCMonth(), d.getUTCDate()));
    };
    await db.reminder.createMany({
      data: [
        { userId: user.id, title: "Ma's birthday", occasion: "Birthday", date: inDays(12), recurring: true, notes: "Loves dark chocolate and Darjeeling" },
        { userId: user.id, title: "Rohan & Isha's anniversary", occasion: "Anniversary", date: inDays(38), recurring: true },
        { userId: user.id, title: "Dad's birthday", occasion: "Birthday", date: inDays(140), recurring: true },
      ],
    });
  }

  const counts = {
    hampers: await db.hamper.count(),
    items: await db.item.count(),
    boxTypes: await db.boxType.count(),
    users: await db.user.count(),
    reviews: await db.review.count(),
  };
  console.log("Done:", counts, { admin: admin.email, user: user.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
