import Image from "next/image";
import Link from "next/link";
import { HamperCard } from "@/components/HamperCard";
import { HeroDecor } from "@/components/ui/HeroDecor";
import { Reveal, StaggerText } from "@/components/ui/Reveal";
import { db } from "@/lib/db";
import { OCCASIONS, unsplash } from "@/lib/rules";

export default async function Home() {
  const featured = await db.hamper.findMany({
    where: { isActive: true, featured: true },
    orderBy: [{ ratingCount: "desc" }, { createdAt: "asc" }],
    take: 6,
    select: {
      id: true, slug: true, name: true, tagline: true, price: true, imageUrl: true, category: true,
      ratingAvg: true, ratingCount: true, _count: { select: { items: true } },
    },
  });

  return (
    <>
      {/* Hero */}
      <div className="relative isolate">
      <HeroDecor />
      <section className="container-luxe grid items-center gap-14 pb-24 pt-12 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
        <div>
          <Reveal y={12}>
            <p className="eyebrow flex items-center gap-3 !text-gold-deep">
              <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold" aria-hidden />
              Hand-assembled luxury gifting
            </p>
          </Reveal>
          <StaggerText text="Gifting, quietly perfected." className="mt-6 text-[56px] leading-[0.98] sm:text-[84px] lg:text-[104px]" />
          <Reveal delay={0.5}>
            <p className="mt-8 max-w-md text-[17px] leading-relaxed text-taupe">
              Curated hampers of fine cacao, rare teas and hand-poured candles, or compose your own, piece by piece, in our 3D studio.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="/hampers" className="btn-primary">Shop hampers</Link>
              <Link href="/build" className="btn-ghost">Build your own</Link>
            </div>
          </Reveal>
        </div>
        <div className="relative h-[520px] sm:h-[620px]">
          <Reveal delay={0.15} className="absolute right-0 top-0 h-[78%] w-[72%] overflow-hidden shadow-[0_40px_80px_-40px_rgba(60,40,20,0.55)]">
            <Image src={unsplash("1608755728617-aefab37d2edd", 1400)} alt="Black-wrapped gift boxes with dried florals" fill priority sizes="(min-width:1024px) 36vw, 70vw" className="object-cover" />
          </Reveal>
          <Reveal delay={0.35} className="absolute bottom-0 left-0 h-[52%] w-[50%] overflow-hidden border-[10px] border-cream shadow-[0_30px_60px_-30px_rgba(60,40,20,0.5)] outline outline-1 outline-gold/40">
            <Image src={unsplash("1481391319762-47dff72954d9", 900)} alt="An assortment of hand-painted truffles" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" />
          </Reveal>
          <Reveal delay={0.55} className="frame-gold absolute bottom-[6%] right-[6%] w-[44%] px-6 py-6">
            <p className="eyebrow !text-gold-deep">This season</p>
            <p className="mt-2 font-display text-2xl leading-tight">The Maison Noir Chocolate Hamper</p>
            <Link href="/hampers/maison-noir-chocolate" className="mt-3 inline-block text-xs uppercase tracking-[0.2em] underline decoration-gold underline-offset-4 hover:text-gold-deep">Discover</Link>
          </Reveal>
        </div>
      </section>
      </div>

      {/* Occasions */}
      <section className="border-y border-gold/25 bg-champagne/50 backdrop-blur-[2px]">
        <div className="container-luxe flex gap-8 overflow-x-auto py-6 text-[12px] uppercase tracking-[0.22em] [scrollbar-width:none]">
          <span className="shrink-0 text-taupe">Shop by occasion</span>
          {OCCASIONS.map((o) => (
            <Link key={o} href={`/hampers?occasion=${encodeURIComponent(o)}`} className="shrink-0 hover:text-gold">{o}</Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="container-luxe py-28">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">The collection</p>
            <h2 className="mt-3 text-5xl sm:text-6xl">Most-gifted hampers</h2>
          </div>
          <Link href="/hampers" className="text-xs uppercase tracking-[0.22em] underline underline-offset-8 hover:text-gold">View all hampers</Link>
        </Reveal>
        <div className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((h, i) => (
            <Reveal key={h.id} delay={(i % 3) * 0.12}>
              <HamperCard hamper={h} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Build your own */}
      <section className="bg-espresso text-alabaster">
        <div className="container-luxe grid items-center gap-14 py-24 lg:grid-cols-2">
          <Reveal className="relative aspect-[5/4] overflow-hidden">
            <Image src={unsplash("1607344645866-009c320b63e0", 1400)} alt="Gold ribbons on black gift boxes" fill sizes="(min-width:1024px) 45vw, 90vw" className="object-cover opacity-90" />
          </Reveal>
          <Reveal delay={0.15}>
            <p className="eyebrow !text-gold">The studio</p>
            <h2 className="mt-4 text-5xl leading-[1.05] sm:text-6xl">Compose a hamper, <em className="text-gold">piece by piece.</em></h2>
            <p className="mt-6 max-w-md leading-relaxed text-alabaster/70">
              Choose a box, then place three to six pieces into its six slots and watch them settle into place in 3D. The price updates as you go: the box plus every piece you pick.
            </p>
            <ul className="mt-8 grid max-w-md grid-cols-3 gap-6 border-t border-alabaster/15 pt-8 text-sm">
              <li><span className="price block font-display text-4xl text-gold">3</span>box finishes</li>
              <li><span className="price block font-display text-4xl text-gold">40+</span>pieces</li>
              <li><span className="price block font-display text-4xl text-gold">6</span>slots</li>
            </ul>
            <Link href="/build" className="btn mt-10 bg-gold text-espresso hover:bg-alabaster">Enter the studio</Link>
          </Reveal>
        </div>
      </section>

      {/* Services */}
      <section className="container-luxe grid gap-12 py-28 md:grid-cols-3">
        {[
          { t: "Send to many", d: "One order, up to five addresses. Each recipient gets the full hamper and their own card. The price is shown per recipient." },
          { t: "Words, beautifully", d: "Stuck on the card? Our AI writer suggests three messages in your chosen tone, each 200 characters or fewer." },
          { t: "Never forget", d: "Save birthdays and anniversaries to your account and see what's coming up next." },
        ].map((s, i) => (
          <Reveal key={s.t} delay={i * 0.12} className="border-t border-espresso pt-6">
            <p className="price font-display text-xl text-gold">0{i + 1}</p>
            <h3 className="mt-3 text-3xl">{s.t}</h3>
            <p className="mt-3 leading-relaxed text-taupe">{s.d}</p>
          </Reveal>
        ))}
      </section>
    </>
  );
}
