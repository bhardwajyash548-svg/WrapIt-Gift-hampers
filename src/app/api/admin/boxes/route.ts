import { NextResponse } from "next/server";
import { adminDbError, revalidateStorefront } from "@/lib/admin";
import { db } from "@/lib/db";
import { apiAdmin } from "@/lib/guards";
import { readJson, zodError } from "@/lib/http";
import { adminBoxSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const { error } = await apiAdmin();
  if (error) return error;
  const parsed = adminBoxSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  try {
    const box = await db.boxType.create({ data: parsed.data });
    revalidateStorefront();
    return NextResponse.json({ box }, { status: 201 });
  } catch (e) {
    return adminDbError(e);
  }
}
