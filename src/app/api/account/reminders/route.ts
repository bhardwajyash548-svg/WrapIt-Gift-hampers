import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiUser } from "@/lib/guards";
import { badRequest, readJson, zodError } from "@/lib/http";
import { reminderSchema } from "@/lib/validation";

export async function GET() {
  const { user, error } = await apiUser();
  if (error) return error;
  const reminders = await db.reminder.findMany({ where: { userId: user.id }, orderBy: { date: "asc" } });
  return NextResponse.json({ reminders });
}

export async function POST(req: Request) {
  const { user, error } = await apiUser();
  if (error) return error;
  const parsed = reminderSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const date = new Date(`${parsed.data.date}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return badRequest("Invalid date");
  const count = await db.reminder.count({ where: { userId: user.id } });
  if (count >= 50) return badRequest("You can save up to 50 reminders.");
  const reminder = await db.reminder.create({
    data: { userId: user.id, title: parsed.data.title, occasion: parsed.data.occasion, date, recurring: parsed.data.recurring, notes: parsed.data.notes || null },
  });
  return NextResponse.json({ reminder }, { status: 201 });
}
