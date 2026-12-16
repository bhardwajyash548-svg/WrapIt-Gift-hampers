import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { AddHamperButton } from "@/components/AddToBag";
import { Reveal } from "@/components/ui/Reveal";
import { Stars } from "@/components/ui/Stars";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/guards";
import { refreshSummary } from "@/lib/reviews";
import { formatINR, SUMMARY_MIN_REVIEWS } from "@/lib/rules";
import { ReviewForm } from "./ReviewForm";

async function getHamper(slug: string) {
  return db.hamper.findFirst({
    where: { slug, isActive: true },
    include: {
      items: { include: { item: true }, orderBy: { item: { price: "desc" } } },
      summary: true,
      reviews: { orderBy: { createdAt: "desc" }, take: 30, include: { user: { select: { name: true } } } },
    },
  });
}

export async function generateMetadata({ params }: PageProps<"/hampers/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const h = await db.hamper.findFirst({ where: { slug, isActive: true }, select: { name: true, tagline: true } });
  return h ? { title: h.name, description: h.tagline } : { title: "Hamper not found" };
}

export default async function HamperPage({ params }: PageProps<"/hampers/[slug]">) {
  const { slug } = await params;
  const [hamper, user] = await Promise.all([getHamper(slug), getSessionUser()]);
  if (!hamper) notFound();

  // Keep the AI summary fresh without blocking the page: regenerate after the response if stale.
  const stale = hamper.ratingCount >= SUMMARY_MIN_REVIEWS && (!hamper.summary || hamper.summary.reviewCount !== hamper.ratingCount);
  if (stale) after(() => refreshSummary(hamper.id));

  const itemsValue = hamper.items.reduce((s, hi) => s + hi.item.price * hi.quantity, 0);
  const mine = user ? hamper.reviews.find((r) => r.userId === user.id) : undefined;
  const summary = hamper.ratingCount >= SUMMARY_MIN_REVIEWS ? hamper.summary : null;
  const isAi = summary && summary.source !== "local";

  return (
    <article className="container-luxe pt-10">
      <nav aria-label="Breadcrumb" className="text-xs uppercase tracking-[0.2em] text-taupe">
        <Link href="/hampers" className="hover:text-gold">Hampers</Link> <span aria-hidden>/</span>{" "}
        <Link href={`/hampers?category=${encodeURIComponent(hamper.category)}`} className="hover:text-gold">{hamper.category}</Link>
      </nav>

      <div className="mt-8 grid gap-14 lg:grid-cols-[1.15fr_1fr]">
        <Reveal y={16}>
          <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
            <Image src={hamper.imageUrl} alt={hamper.name} fill priority sizes="(min-width:1024px) 55vw, 95vw" className="object-cover" />
          </div>
          <div className="mt-4 grid grid-cols-5 gap-3">
            {hamper.items.slice(0, 5).map((hi) => (
              <div key={hi.itemId} className="relative aspect-square overflow-hidden bg-ivory">
                <Image src={hi.item.imageUrl} alt={hi.item.name} fill sizes="12vw" className="object-cover" />
              </div>
            ))}
          </div>
        </Reveal>

        <div className="lg:sticky lg:top-32 lg:self-start">
          <Reveal>
            <p className="eyebrow">{hamper.occasions.join(" · ")}</p>
            <h1 className="mt-4 text-5xl leading-[1.02] sm:text-6xl">{hamper.name}</h1>
            <p className="mt-3 font-display text-2xl italic text-taupe">{hamper.tagline}</p>
            <div className="mt-6 flex items-center gap-3 text-sm">
              {hamper.ratingCount > 0 ? (
                <a href="#reviews" className="flex items-center gap-2 hover:text-gold">
                  <Stars value={hamper.ratingAvg} />
                  <span className="price">{hamper.ratingAvg.toFixed(1)} ({hamper.ratingCount} review{hamper.ratingCount === 1 ? "" : "s"})</span>
                </a>
              ) : (
                <span className="text-taupe">No reviews yet</span>
              )}
            </div>
            <div className="mt-8 flex items-baseline gap-4 border-t border-sand pt-8">
              <p className="price font-display text-5xl">{formatINR(hamper.price)}</p>
              {itemsValue > hamper.price && <p className="price text-sm text-taupe">Pieces valued at {formatINR(itemsValue)}</p>}
            </div>
            <p className="mt-6 leading-relaxed text-taupe">{hamper.description}</p>
            <div className="mt-8"><AddHamperButton hamperId={hamper.id} slug={hamper.slug} /></div>
            <ul className="mt-8 space-y-2 text-sm text-taupe">
              <li>Complimentary delivery above ₹2,500 per recipient</li>
              <li>Send to up to five addresses in one order</li>
              <li>Handwritten-style gift card, up to 200 characters</li>
            </ul>
          </Reveal>
        </div>
      </div>

      {/* Included items */}
      <section className="mt-28" aria-labelledby="inside">
        <Reveal>
          <p className="eyebrow">Inside the box</p>
          <h2 id="inside" className="mt-3 text-5xl">{hamper.items.length} pieces, chosen together</h2>
        </Reveal>
        <ul className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {hamper.items.map((hi, i) => (
            <Reveal key={hi.itemId} delay={(i % 3) * 0.08}>
              <li className="flex gap-5">
                <div className="relative h-28 w-24 shrink-0 overflow-hidden bg-ivory">
                  <Image src={hi.item.imageUrl} alt="" fill sizes="96px" className="object-cover" />
                </div>
                <div>
                  <p className="eyebrow !text-[10px]">{hi.item.category}</p>
                  <h3 className="mt-1 text-2xl leading-tight">{hi.item.name}{hi.quantity > 1 ? ` ×${hi.quantity}` : ""}</h3>
                  <p className="mt-1 text-sm text-taupe">{hi.item.description}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Reviews */}
      <section id="reviews" className="mt-28 scroll-mt-32 border-t border-sand pt-16" aria-labelledby="reviews-h">
        <div className="grid gap-14 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="eyebrow">Reviews</p>
            <h2 id="reviews-h" className="mt-3 text-5xl">What customers say</h2>
            {hamper.ratingCount > 0 && (
              <div className="mt-6 flex items-center gap-4">
                <span className="price font-display text-6xl">{hamper.ratingAvg.toFixed(1)}</span>
                <div>
                  <Stars value={hamper.ratingAvg} size={18} />
                  <p className="price mt-1 text-sm text-taupe">{hamper.ratingCount} review{hamper.ratingCount === 1 ? "" : "s"}</p>
                </div>
              </div>
            )}

            {summary ? (
              <div className="mt-10 border border-gold/40 bg-ivory p-7">
                <p className="text-[10px] uppercase tracking-[0.24em] text-gold">
                  {isAi ? "AI-generated from customer reviews" : "Summarised from customer reviews"}
                </p>
                <p className="mt-2 font-display text-2xl">Customers say</p>
                <p className="mt-3 leading-relaxed text-espresso/90">{summary.summary}</p>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {summary.tags.map((t) => (
                    <li key={t} className="border border-sand bg-alabaster px-3 py-1 text-xs">{t}</li>
                  ))}
                </ul>
                <p className="price mt-4 text-[11px] text-taupe">Based on {summary.reviewCount} reviews</p>
              </div>
            ) : hamper.ratingCount >= SUMMARY_MIN_REVIEWS ? (
              <p className="mt-10 text-sm text-taupe">A summary of these reviews is being prepared. Refresh in a moment.</p>
            ) : (
              <p className="mt-10 text-sm text-taupe">Once this hamper has {SUMMARY_MIN_REVIEWS} reviews, we&apos;ll summarise what customers say.</p>
            )}

            <div className="mt-10">
              {user ? (
                <ReviewForm hamperId={hamper.id} existing={mine ? { rating: mine.rating, body: mine.body } : undefined} />
              ) : (
                <p className="text-sm text-taupe">
                  <Link href={`/login?callbackUrl=${encodeURIComponent(`/hampers/${hamper.slug}#reviews`)}`} className="text-espresso underline underline-offset-4 hover:text-gold">Sign in</Link> to rate this hamper.
                </p>
              )}
            </div>
          </div>

          <ul className="divide-y divide-sand">
            {hamper.reviews.length === 0 && <li className="py-6 text-taupe">Be the first to review this hamper.</li>}
            {hamper.reviews.map((r) => (
              <li key={r.id} className="py-7 first:pt-0">
                <div className="flex items-center justify-between">
                  <Stars value={r.rating} size={13} />
                  <time className="text-xs text-taupe" dateTime={r.createdAt.toISOString()}>
                    {r.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </time>
                </div>
                <p className="mt-3 leading-relaxed">{r.body}</p>
                <p className="mt-2 text-xs uppercase tracking-[0.18em] text-taupe">{r.user.name}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  );
}
