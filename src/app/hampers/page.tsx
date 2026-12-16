import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HamperCard } from "@/components/HamperCard";
import { Reveal } from "@/components/ui/Reveal";
import { listHampers, parseFilters } from "@/lib/catalog";
import { HAMPER_CATEGORIES, OCCASIONS } from "@/lib/rules";
import { FilterBar } from "./FilterBar";

export const metadata: Metadata = { title: "Gift hampers" };

export default async function HampersPage({ searchParams }: PageProps<"/hampers">) {
  const filters = parseFilters(await searchParams);
  const hampers = await listHampers(filters);
  const active = [filters.q && `“${filters.q}”`, filters.category, filters.occasion].filter(Boolean);

  return (
    <section className="container-luxe pt-14">
      <Reveal>
        <p className="eyebrow">The collection</p>
        <h1 className="mt-3 text-6xl sm:text-7xl">{filters.occasion ? `${filters.occasion} hampers` : filters.category ?? "All hampers"}</h1>
        <p className="mt-4 max-w-xl text-taupe">Each hamper is assembled by hand the day it ships, in a box made to be kept.</p>
      </Reveal>

      <div className="mt-12 border-y border-sand py-8">
        <Suspense>
          <FilterBar categories={HAMPER_CATEGORIES} occasions={OCCASIONS} />
        </Suspense>
      </div>

      <div className="mt-6 flex items-center justify-between text-sm text-taupe" aria-live="polite">
        <span className="price">
          {hampers.length} hamper{hampers.length === 1 ? "" : "s"}{active.length ? ` · ${active.join(" · ")}` : ""}
        </span>
        {active.length > 0 && <Link href="/hampers" className="text-xs uppercase tracking-[0.2em] underline underline-offset-4 hover:text-gold">Clear filters</Link>}
      </div>

      {hampers.length === 0 ? (
        <div className="py-32 text-center">
          <p className="font-display text-4xl">Nothing matches, yet.</p>
          <p className="mt-3 text-taupe">Try a different search, or compose exactly what you have in mind.</p>
          <Link href="/build" className="btn-primary mt-8">Build your own</Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {hampers.map((h, i) => (
            <Reveal key={h.id} delay={(i % 3) * 0.08}>
              <HamperCard hamper={h} priority={i < 3} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
