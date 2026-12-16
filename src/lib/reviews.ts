import "server-only";
import { summarizeReviews } from "./ai";
import { db } from "./db";
import { SUMMARY_MIN_REVIEWS } from "./rules";

export async function refreshRating(hamperId: string) {
  const agg = await db.review.aggregate({ where: { hamperId }, _avg: { rating: true }, _count: { _all: true } });
  await db.hamper.update({
    where: { id: hamperId },
    data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count._all },
  });
  return agg._count._all;
}

/** (Re)generates the "Customers say" summary when there are enough reviews and it is stale. */
export async function refreshSummary(hamperId: string, opts: { force?: boolean } = {}) {
  const hamper = await db.hamper.findUnique({
    where: { id: hamperId },
    select: { name: true, summary: true, reviews: { select: { rating: true, body: true }, orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!hamper) return;
  const count = hamper.reviews.length;
  if (count < SUMMARY_MIN_REVIEWS) {
    if (hamper.summary) await db.reviewSummary.delete({ where: { hamperId } });
    return;
  }
  if (!opts.force && hamper.summary && hamper.summary.reviewCount === count) return;

  const result = await summarizeReviews(hamper.name, hamper.reviews);
  await db.reviewSummary.upsert({
    where: { hamperId },
    update: { summary: result.summary, tags: result.tags, reviewCount: count, source: result.source, generatedAt: new Date() },
    create: { hamperId, summary: result.summary, tags: result.tags, reviewCount: count, source: result.source },
  });
}
