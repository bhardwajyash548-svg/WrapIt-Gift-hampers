import { revalidatePath } from "next/cache";
import { after, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiUser } from "@/lib/guards";
import { readJson, zodError } from "@/lib/http";
import { refreshRating, refreshSummary } from "@/lib/reviews";
import { reviewSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const { user, error } = await apiUser();
  if (error) return error;
  const parsed = reviewSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const { hamperId, rating, body } = parsed.data;

  const hamper = await db.hamper.findFirst({ where: { id: hamperId, isActive: true }, select: { id: true, slug: true } });
  if (!hamper) return NextResponse.json({ error: "Hamper not found" }, { status: 404 });

  // One review per user per hamper; posting again updates it.
  await db.review.upsert({
    where: { userId_hamperId: { userId: user.id, hamperId } },
    update: { rating, body },
    create: { userId: user.id, hamperId, rating, body },
  });
  await refreshRating(hamperId);
  // Regenerate the AI summary after the response is sent so the user isn't kept waiting.
  after(async () => {
    await refreshSummary(hamperId);
    revalidatePath(`/hampers/${hamper.slug}`);
  });
  revalidatePath(`/hampers/${hamper.slug}`);
  return NextResponse.json({ ok: true }, { status: 201 });
}
