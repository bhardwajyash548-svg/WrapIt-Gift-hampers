"use client";

import { useState } from "react";
import { ITEM_CATEGORIES } from "@/lib/rules";
import { Field, ImagePreview } from "./Field";
import { useAdminSubmit } from "./useAdminSubmit";

const SHAPES = ["BOX", "JAR", "TIN", "BAR", "BOTTLE", "CANDLE", "POUCH"] as const;
type Initial = { id?: string; slug: string; name: string; description: string; category: string; price: number; imageUrl: string; shape: (typeof SHAPES)[number]; accentHex: string; isActive: boolean };

export function ItemForm({ initial }: { initial?: Initial }) {
  const [f, setF] = useState<Initial>(initial ?? { slug: "", name: "", description: "", category: "Chocolates", price: 500, imageUrl: "", shape: "BOX", accentHex: "#B68D40", isActive: true });
  const { submit, errors, message, pending } = useAdminSubmit(initial?.id ? `/api/admin/items/${initial.id}` : "/api/admin/items", initial?.id ? "PUT" : "POST", "/admin/items");
  const set = <K extends keyof Initial>(k: K, v: Initial[K]) => setF((x) => ({ ...x, [k]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); const { id: _id, ...body } = f; void submit(body); }} className="grid gap-10 lg:grid-cols-[1fr_280px]" noValidate>
      <div className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="name" label="Name" error={errors.name}>
            <input id="name" className="field" value={f.name} onChange={(e) => { set("name", e.target.value); if (!initial?.id) set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} />
          </Field>
          <Field id="slug" label="Slug" error={errors.slug}><input id="slug" className="field" value={f.slug} onChange={(e) => set("slug", e.target.value)} /></Field>
        </div>
        <Field id="description" label="Description" error={errors.description}>
          <textarea id="description" rows={3} className="field resize-y" value={f.description} onChange={(e) => set("description", e.target.value)} />
        </Field>
        <div className="grid gap-6 sm:grid-cols-4">
          <Field id="price" label="Price (₹)" error={errors.price}><input id="price" type="number" min={1} className="field price" value={f.price} onChange={(e) => set("price", Number(e.target.value))} /></Field>
          <Field id="category" label="Category" error={errors.category}>
            <select id="category" className="field" value={f.category} onChange={(e) => set("category", e.target.value)}>{ITEM_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field id="shape" label="3D shape" error={errors.shape}>
            <select id="shape" className="field" value={f.shape} onChange={(e) => set("shape", e.target.value as Initial["shape"])}>{SHAPES.map((s) => <option key={s}>{s}</option>)}</select>
          </Field>
          <Field id="accentHex" label="3D colour" error={errors.accentHex}>
            <div className="flex items-center gap-2"><input type="color" value={f.accentHex} onChange={(e) => set("accentHex", e.target.value.toUpperCase())} className="h-9 w-10" aria-label="Pick colour" /><input id="accentHex" className="field price" value={f.accentHex} onChange={(e) => set("accentHex", e.target.value)} /></div>
          </Field>
        </div>
        <Field id="imageUrl" label="Image URL (https://images.unsplash.com/…)" error={errors.imageUrl}><input id="imageUrl" className="field" value={f.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={(e) => set("isActive", e.target.checked)} className="accent-[#B68D40]" /> Available in the studio</label>
        {message && <p role="alert" className="text-sm text-danger">{message}</p>}
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : initial?.id ? "Save changes" : "Create item"}</button>
      </div>
      <aside><ImagePreview url={f.imageUrl} /></aside>
    </form>
  );
}
