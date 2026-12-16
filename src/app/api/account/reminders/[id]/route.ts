import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiUser } from "@/lib/guards";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/account/reminders/[id]">) {
  const { user, error } = await apiUser();
  if (error) return error;
  const { id } = await ctx.params;
  const res = await db.reminder.deleteMany({ where: { id, userId: user.id } });
  if (res.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
