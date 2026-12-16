import { NextResponse } from "next/server";
import { adminDbError } from "@/lib/admin";
import { db } from "@/lib/db";
import { apiAdmin } from "@/lib/guards";
import { readJson, zodError } from "@/lib/http";
import { adminOrderStatusSchema } from "@/lib/validation";

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/orders/[id]">) {
  const { error } = await apiAdmin();
  if (error) return error;
  const { id } = await ctx.params;
  const parsed = adminOrderStatusSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  try {
    const order = await db.order.update({ where: { id }, data: { status: parsed.data.status }, select: { id: true, status: true } });
    return NextResponse.json({ order });
  } catch (e) {
    return adminDbError(e);
  }
}
