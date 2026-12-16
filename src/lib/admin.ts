import "server-only";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";

export function adminDbError(err: unknown) {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return NextResponse.json({ error: "That slug is already in use.", fieldErrors: { slug: "Already in use" } }, { status: 409 });
    if (err.code === "P2025") return NextResponse.json({ error: "Not found." }, { status: 404 });
    if (err.code === "P2003") return NextResponse.json({ error: "One of the referenced records doesn't exist." }, { status: 400 });
  }
  console.error("[admin]", err);
  return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
}

export function revalidateStorefront(slug?: string) {
  revalidatePath("/");
  revalidatePath("/hampers");
  revalidatePath("/build");
  if (slug) revalidatePath(`/hampers/${slug}`);
}
