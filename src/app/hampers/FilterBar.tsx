"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

const PRICES = [
  { label: "Any price", min: "", max: "" },
  { label: "Under ₹3,500", min: "", max: "3499" },
  { label: "₹3,500 – ₹4,500", min: "3500", max: "4500" },
  { label: "₹4,500 – ₹5,500", min: "4500", max: "5500" },
  { label: "₹5,500 and above", min: "5500", max: "" },
];

export function FilterBar({ categories, occasions }: { categories: readonly string[]; occasions: readonly string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const first = useRef(true);

  function update(patch: Record<string, string>) {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  // Debounced keyword search
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => update({ q: q.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const priceValue = PRICES.findIndex((p) => p.min === (sp.get("min") ?? "") && p.max === (sp.get("max") ?? ""));
  const select = "w-full appearance-none bg-transparent border-b border-sand py-2.5 pr-6 text-[14px] focus:border-gold focus:outline-none cursor-pointer";

  return (
    <form
      role="search"
      action={pathname}
      method="get"
      onSubmit={(e) => {
        e.preventDefault();
        update({ q: q.trim() });
      }}
      className={`grid gap-6 transition-opacity md:grid-cols-[2fr_1fr_1fr_1fr_1fr] ${pending ? "opacity-60" : ""}`}
    >
      <div>
        <label htmlFor="q" className="label-luxe">Search</label>
        <input id="q" name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Truffles, matcha, candle…" className="field" />
      </div>
      <div>
        <label htmlFor="category" className="label-luxe">Category</label>
        <select id="category" name="category" className={select} value={sp.get("category") ?? ""} onChange={(e) => update({ category: e.target.value })}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="occasion" className="label-luxe">Occasion</label>
        <select id="occasion" name="occasion" className={select} value={sp.get("occasion") ?? ""} onChange={(e) => update({ occasion: e.target.value })}>
          <option value="">Any occasion</option>
          {occasions.map((o) => <option key={o}>{o}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="price" className="label-luxe">Price</label>
        <select
          id="price"
          className={select}
          value={String(Math.max(0, priceValue))}
          onChange={(e) => {
            const p = PRICES[Number(e.target.value)] ?? PRICES[0]!;
            update({ min: p.min, max: p.max });
          }}
        >
          {PRICES.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="sort" className="label-luxe">Sort</label>
        <select id="sort" name="sort" className={select} value={sp.get("sort") ?? "featured"} onChange={(e) => update({ sort: e.target.value === "featured" ? "" : e.target.value })}>
          <option value="featured">Featured</option>
          <option value="price-asc">Price, low to high</option>
          <option value="price-desc">Price, high to low</option>
          <option value="rating">Top rated</option>
          <option value="newest">Newest</option>
        </select>
      </div>
    </form>
  );
}
