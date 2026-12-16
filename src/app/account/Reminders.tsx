"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { daysUntil, nextOccurrence, upcoming, type ReminderLike } from "@/lib/reminders";
import { reminderSchema } from "@/lib/validation";

const OCCASION_TYPES = ["Birthday", "Anniversary", "Wedding", "Diwali", "Christmas", "New Baby", "Other"];

type R = ReminderLike & { date: string };

function fmt(d: Date) {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" });
}

export function Reminders({ initial }: { initial: R[] }) {
  const [list, setList] = useState<R[]>(initial);
  const [form, setForm] = useState({ title: "", occasion: "Birthday", date: "", recurring: true, notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const soon = upcoming(list, 60);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const parsed = reminderSchema.safeParse(form);
    if (!parsed.success) {
      const fe: Record<string, string> = {};
      for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
      return setErrors(fe);
    }
    setErrors({});
    setPending(true);
    const res = await fetch("/api/account/reminders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
    setPending(false);
    const data = (await res.json()) as { reminder?: R & { date: string }; error?: string };
    if (!res.ok || !data.reminder) return setErrors({ _: data.error ?? "Couldn't save reminder." });
    setList((l) => [...l, { ...data.reminder!, date: String(data.reminder!.date).slice(0, 10) }]);
    setForm({ title: "", occasion: form.occasion, date: "", recurring: true, notes: "" });
  }

  async function remove(id: string) {
    const prev = list;
    setList((l) => l.filter((r) => r.id !== id));
    const res = await fetch(`/api/account/reminders/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) setList(prev);
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <h2 className="text-4xl">Coming up</h2>
        <p className="mt-1 text-sm text-taupe">Occasions in the next 60 days.</p>
        {soon.length === 0 ? (
          <p className="mt-8 border border-dashed border-sand p-10 text-center text-taupe">Nothing in the next two months. Add a date and we&apos;ll keep it here.</p>
        ) : (
          <ul className="mt-6 space-y-3">
            <AnimatePresence initial={false}>
              {soon.map((r) => {
                const days = daysUntil(r.next);
                return (
                  <motion.li key={r.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="flex items-center gap-6 border border-sand bg-ivory/60 p-5">
                    <div className="w-16 text-center">
                      <p className="price font-display text-4xl leading-none">{days}</p>
                      <p className="text-[10px] uppercase tracking-[0.18em] text-taupe">{days === 1 ? "day" : "days"}</p>
                    </div>
                    <div className="flex-1">
                      <p className="font-display text-2xl leading-tight">{r.title}</p>
                      <p className="text-sm text-taupe">{r.occasion} · {fmt(r.next)}{days === 0 ? " · today" : ""}</p>
                    </div>
                    <Link href={`/hampers?occasion=${encodeURIComponent(r.occasion === "Other" ? "Just Because" : r.occasion)}`} className="text-[11px] uppercase tracking-[0.18em] underline underline-offset-4 hover:text-gold">
                      Find a gift
                    </Link>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}

        <h3 className="mt-14 text-3xl">All saved dates</h3>
        <ul className="mt-4 divide-y divide-sand border-y border-sand">
          {list.length === 0 && <li className="py-5 text-sm text-taupe">No saved dates yet.</li>}
          {list.map((r) => {
            const next = nextOccurrence(r.date, r.recurring);
            return (
              <li key={r.id} className="flex items-center justify-between gap-4 py-4 text-sm">
                <div>
                  <p className="font-medium">{r.title}</p>
                  <p className="text-taupe">{r.occasion} · {fmt(new Date(r.date))}{r.recurring ? " · every year" : ""}{next ? "" : " · passed"}</p>
                  {r.notes && <p className="mt-1 text-xs text-taupe">{r.notes}</p>}
                </div>
                <button onClick={() => remove(r.id)} className="text-[11px] uppercase tracking-[0.18em] text-taupe hover:text-danger" aria-label={`Delete reminder ${r.title}`}>Delete</button>
              </li>
            );
          })}
        </ul>
      </div>

      <form onSubmit={add} className="card h-fit p-7" noValidate>
        <p className="eyebrow">Add an occasion</p>
        <div className="mt-5 space-y-6">
          <div>
            <label htmlFor="r-title" className="label-luxe">Whose occasion?</label>
            <input id="r-title" className="field" maxLength={80} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Ma's birthday" aria-invalid={!!errors.title} />
            {errors.title && <p className="mt-1 text-xs text-danger">{errors.title}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="r-occ" className="label-luxe">Occasion</label>
              <select id="r-occ" className="field" value={form.occasion} onChange={(e) => setForm({ ...form, occasion: e.target.value })}>
                {OCCASION_TYPES.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="r-date" className="label-luxe">Date</label>
              <input id="r-date" type="date" className="field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} aria-invalid={!!errors.date} />
              {errors.date && <p className="mt-1 text-xs text-danger">{errors.date}</p>}
            </div>
          </div>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.checked })} className="h-4 w-4 accent-[#B68D40]" />
            Repeats every year
          </label>
          <div>
            <label htmlFor="r-notes" className="label-luxe">Notes (optional)</label>
            <input id="r-notes" className="field" maxLength={200} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Loves dark chocolate" />
          </div>
          {errors._ && <p role="alert" className="text-sm text-danger">{errors._}</p>}
          <button className="btn-primary w-full" disabled={pending}>{pending ? "Saving…" : "Save reminder"}</button>
        </div>
      </form>
    </div>
  );
}
