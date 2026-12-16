"use client";

import { useState } from "react";
import { Field, ImagePreview } from "./Field";
import { useAdminSubmit } from "./useAdminSubmit";

type Initial = { id?: string; slug: string; name: string; description: string; material: string; price: number; imageUrl: string; colorHex: string; accentHex: string; isActive: boolean };

export function BoxForm({ initial }: { initial?: Initial }) {
  const [f, setF] = useState<Initial>(initial ?? { slug: "", name: "", description: "", material: "", price: 499, imageUrl: "", colorHex: "#E2D7C7", accentHex: "#B68D40", isActive: true });
  const { submit, errors, message, pending } = useAdminSubmit(initial?.id ? `/api/admin/boxes/${initial.id}` : "/api/admin/boxes", initial?.id ? "PUT" : "POST", "/admin/boxes");
  const set = <K extends keyof Initial>(k: K, v: Initial[K]) => setF((x) => ({ ...x, [k]: v }));
  const color = (k: "colorHex" | "accentHex", label: string) => (
    <Field id={k} label={label} error={errors[k]}>
      <div className="flex items-center gap-2"><input type="color" value={f[k]} onChange={(e) => set(k, e.target.value.toUpperCase())} className="h-9 w-10" aria-label={label} /><input id={k} className="field price" value={f[k]} onChange={(e) => set(k, e.target.value)} /></div>
    </Field>
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); const { id: _id, ...body } = f; void submit(body); }} className="grid gap-10 lg:grid-cols-[1fr_280px]" noValidate>
      <div className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="name" label="Name" error={errors.name}>
            <input id="name" className="field" value={f.name} onChange={(e) => { set("name", e.target.value); if (!initial?.id) set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} />
          </Field>
          <Field id="slug" label="Slug" error={errors.slug}><input id="slug" className="field" value={f.slug} onChange={(e) => set("slug", e.target.value)} /></Field>
        </div>
        <Field id="material" label="Material" error={errors.material}><input id="material" className="field" value={f.material} onChange={(e) => set("material", e.target.value)} placeholder="e.g. Matte black rigid board, satin lining" /></Field>
        <Field id="description" label="Description" error={errors.description}><textarea id="description" rows={3} className="field resize-y" value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
        <div className="grid gap-6 sm:grid-cols-3">
          <Field id="price" label="Price (₹)" error={errors.price}><input id="price" type="number" min={1} className="field price" value={f.price} onChange={(e) => set("price", Number(e.target.value))} /></Field>
          {color("colorHex", "Box colour")}
          {color("accentHex", "Ribbon colour")}
        </div>
        <Field id="imageUrl" label="Image URL (https://images.unsplash.com/…)" error={errors.imageUrl}><input id="imageUrl" className="field" value={f.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={(e) => set("isActive", e.target.checked)} className="accent-[#B68D40]" /> Available in the studio</label>
        {message && <p role="alert" className="text-sm text-danger">{message}</p>}
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : initial?.id ? "Save changes" : "Create box"}</button>
      </div>
      <aside><ImagePreview url={f.imageUrl} /></aside>
    </form>
  );
}
