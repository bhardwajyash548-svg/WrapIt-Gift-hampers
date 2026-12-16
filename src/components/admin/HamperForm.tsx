"use client";

import { useState } from "react";
import { formatINR, HAMPER_CATEGORIES, OCCASIONS } from "@/lib/rules";
import { Field, ImagePreview } from "./Field";
import { useAdminSubmit } from "./useAdminSubmit";

type Item = { id: string; name: string; category: string; price: number };
type Initial = {
  id?: string; slug: string; name: string; tagline: string; description: string; price: number; imageUrl: string;
  category: string; occasions: string[]; featured: boolean; isActive: boolean; itemIds: string[];
};

export function HamperForm({ initial, items }: { initial?: Initial; items: Item[] }) {
  const [f, setF] = useState<Initial>(
    initial ?? { slug: "", name: "", tagline: "", description: "", price: 2990, imageUrl: "", category: "Gourmet", occasions: [], featured: false, isActive: true, itemIds: [] },
  );
  const { submit, errors, message, pending } = useAdminSubmit(initial?.id ? `/api/admin/hampers/${initial.id}` : "/api/admin/hampers", initial?.id ? "PUT" : "POST", "/admin/hampers");
  const set = <K extends keyof Initial>(k: K, v: Initial[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (k: "occasions" | "itemIds", v: string) => set(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]);
  const value = items.filter((i) => f.itemIds.includes(i.id)).reduce((s, i) => s + i.price, 0);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const { id: _id, ...body } = f;
        void submit({ ...body, price: Number(f.price) });
      }}
      className="grid gap-10 lg:grid-cols-[1fr_280px]"
      noValidate
    >
      <div className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="name" label="Name" error={errors.name}>
            <input id="name" className="field" value={f.name} onChange={(e) => { set("name", e.target.value); if (!initial?.id) set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} />
          </Field>
          <Field id="slug" label="Slug (URL)" error={errors.slug}>
            <input id="slug" className="field" value={f.slug} onChange={(e) => set("slug", e.target.value)} />
          </Field>
        </div>
        <Field id="tagline" label="Tagline" error={errors.tagline}>
          <input id="tagline" className="field" value={f.tagline} onChange={(e) => set("tagline", e.target.value)} />
        </Field>
        <Field id="description" label="Description" error={errors.description}>
          <textarea id="description" rows={4} className="field resize-y" value={f.description} onChange={(e) => set("description", e.target.value)} />
        </Field>
        <div className="grid gap-6 sm:grid-cols-3">
          <Field id="price" label="Price (₹)" error={errors.price}>
            <input id="price" type="number" min={1} className="field price" value={f.price} onChange={(e) => set("price", Number(e.target.value))} />
          </Field>
          <Field id="category" label="Category" error={errors.category}>
            <select id="category" className="field" value={f.category} onChange={(e) => set("category", e.target.value)}>
              {HAMPER_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <div className="flex items-end gap-6 pb-2 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.featured} onChange={(e) => set("featured", e.target.checked)} className="accent-[#B68D40]" /> Featured</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.isActive} onChange={(e) => set("isActive", e.target.checked)} className="accent-[#B68D40]" /> Live</label>
          </div>
        </div>
        <Field id="imageUrl" label="Image URL (https://images.unsplash.com/…)" error={errors.imageUrl}>
          <input id="imageUrl" className="field" value={f.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} placeholder="https://images.unsplash.com/photo-…?auto=format&fit=crop&w=1200&q=80" />
        </Field>
        <fieldset>
          <legend className="label-luxe">Occasions</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {OCCASIONS.map((o) => (
              <button type="button" key={o} onClick={() => toggle("occasions", o)} aria-pressed={f.occasions.includes(o)} className={`border px-3 py-1 text-xs ${f.occasions.includes(o) ? "border-espresso bg-espresso text-alabaster" : "border-sand"}`}>{o}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label-luxe">Included items ({f.itemIds.length}) · pieces valued at <span className="price">{formatINR(value)}</span></legend>
          {errors.itemIds && <p className="text-xs text-danger">{errors.itemIds}</p>}
          <div className="mt-2 grid max-h-80 gap-1 overflow-y-auto border border-sand p-3 sm:grid-cols-2">
            {items.map((i) => (
              <label key={i.id} className="flex items-center gap-2 py-1 text-sm">
                <input type="checkbox" checked={f.itemIds.includes(i.id)} onChange={() => toggle("itemIds", i.id)} className="accent-[#B68D40]" />
                <span className="flex-1 truncate">{i.name}</span>
                <span className="price text-xs text-taupe">{formatINR(i.price)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {message && <p role="alert" className="text-sm text-danger">{message}</p>}
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : initial?.id ? "Save changes" : "Create hamper"}</button>
      </div>
      <aside><ImagePreview url={f.imageUrl} /></aside>
    </form>
  );
}
