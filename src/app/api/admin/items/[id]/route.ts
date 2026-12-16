import { NextResponse } from "next/server";
import { adminDbError, revalidateStorefront } from "@/lib/admin";
import { db } from "@/lib/db";
import { apiAdmin } from "@/lib/guards";
import { readJson, zodError } from "@/lib/http";
import { adminItemSchema } from "@/lib/validation";

export async function PUT(req: Request, ctx: RouteContext<"/api/admin/items/[id]">) {
  const { error } = await apiAdmin();
  if (error) return error;
  const { id } = await ctx.params;
  const parsed = adminItemSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  try {
    const item = await db.item.update({ where: { id }, data: parsed.data });
    revalidateStorefront();
    return NextResponse.json({ item });
  } catch (e) {
    return adminDbError(e);
  }
}
