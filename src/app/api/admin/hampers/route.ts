import { NextResponse } from "next/server";
import { adminDbError, revalidateStorefront } from "@/lib/admin";
import { db } from "@/lib/db";
import { apiAdmin } from "@/lib/guards";
import { badRequest, readJson, zodError } from "@/lib/http";
import { adminHamperSchema } from "@/lib/validation";

export async function GET() {
  const { error } = await apiAdmin();
  if (error) return error;
  return NextResponse.json({ hampers: await db.hamper.findMany({ orderBy: { createdAt: "desc" } }) });
}

export async function POST(req: Request) {
  const { error } = await apiAdmin();
  if (error) return error;
  const parsed = adminHamperSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const { itemIds, ...data } = parsed.data;
  const found = await db.item.count({ where: { id: { in: itemIds } } });
  if (found !== new Set(itemIds).size) return badRequest("One or more selected items don't exist.");
  try {
    const hamper = await db.hamper.create({
      data: { ...data, items: { create: [...new Set(itemIds)].map((itemId) => ({ itemId })) } },
    });
    revalidateStorefront(hamper.slug);
    return NextResponse.json({ hamper }, { status: 201 });
  } catch (e) {
    return adminDbError(e);
  }
}
