import { NextResponse } from "next/server";
import { adminDbError, revalidateStorefront } from "@/lib/admin";
import { db } from "@/lib/db";
import { apiAdmin } from "@/lib/guards";
import { badRequest, readJson, zodError } from "@/lib/http";
import { adminHamperSchema } from "@/lib/validation";

export async function PUT(req: Request, ctx: RouteContext<"/api/admin/hampers/[id]">) {
  const { error } = await apiAdmin();
  if (error) return error;
  const { id } = await ctx.params;
  const parsed = adminHamperSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const { itemIds, ...data } = parsed.data;
  const unique = [...new Set(itemIds)];
  if ((await db.item.count({ where: { id: { in: unique } } })) !== unique.length) return badRequest("One or more selected items don't exist.");
  try {
    const before = await db.hamper.findUniqueOrThrow({ where: { id }, select: { slug: true } });
    const hamper = await db.$transaction(async (tx) => {
      await tx.hamperItem.deleteMany({ where: { hamperId: id } });
      return tx.hamper.update({ where: { id }, data: { ...data, items: { create: unique.map((itemId) => ({ itemId })) } } });
    });
    revalidateStorefront(before.slug);
    revalidateStorefront(hamper.slug);
    return NextResponse.json({ hamper });
  } catch (e) {
    return adminDbError(e);
  }
}
