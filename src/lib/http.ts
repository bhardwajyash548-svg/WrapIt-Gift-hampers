import "server-only";
import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function badRequest(message: string, fieldErrors?: Record<string, string>) {
  return NextResponse.json({ error: message, fieldErrors }, { status: 400 });
}

export function zodError(err: ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    fieldErrors[key] ??= issue.message;
  }
  return badRequest(err.issues[0]?.message ?? "Invalid input", fieldErrors);
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}
