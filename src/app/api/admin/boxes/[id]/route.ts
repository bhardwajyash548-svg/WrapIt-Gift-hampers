import { NextResponse } from "next/server";
import { adminDbError, revalidateStorefront } from "@/lib/admin";
import { db } from "@/lib/db";
import { apiAdmin } from "@/lib/guards";
import { readJson, zodError } from "@/lib/http";
import { adminBoxSchema } from "@/lib/validation";

export async function PUT(req: Request, ctx: RouteContext<"/api/admin/boxes/[id]">) {
  const { error } = await apiAdmin();
  if (error) return error;
  const { id } = await ctx.params;
  const parsed = adminBoxSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  try {
    const box = await db.boxType.update({ where: { id }, data: parsed.data });
    revalidateStorefront();
    return NextResponse.json({ box });
  } catch (e) {
    return adminDbError(e);
  }
}
