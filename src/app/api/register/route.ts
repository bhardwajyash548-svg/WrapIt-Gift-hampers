import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { readJson, zodError } from "@/lib/http";
import { registerSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const parsed = registerSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const { name, email, password } = parsed.data;

  const exists = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });

  // Role is never taken from the request: self-registration always creates a USER.
  await db.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12), role: "USER" } });
  return NextResponse.json({ ok: true }, { status: 201 });
}
