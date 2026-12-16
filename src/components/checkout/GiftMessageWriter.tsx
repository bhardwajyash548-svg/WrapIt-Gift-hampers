"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { GIFT_MESSAGE_MAX, OCCASIONS } from "@/lib/rules";

const TONES = ["Warm", "Playful", "Formal", "Poetic", "Heartfelt", "Witty"] as const;
const RELATIONS = ["Partner", "Mother", "Father", "Sister", "Brother", "Friend", "Colleague", "Client", "Grandparent", "Teacher"];

export function GiftMessageWriter({ recipientName, onApply }: { recipientName?: string; onApply: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const [occasion, setOccasion] = useState<string>("Birthday");
  const [relation, setRelation] = useState("Friend");
  const [tone, setTone] = useState<(typeof TONES)[number]>("Warm");
  const [options, setOptions] = useState<string[]>([]);
  const [source, setSource] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/gift-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ occasion, relation, tone, recipientName: recipientName?.split(" ")[0] || undefined }),
      });
      const data = (await res.json()) as { messages?: string[]; source?: string; error?: string };
      if (!res.ok || !data.messages) throw new Error(data.error ?? "Couldn't write messages right now.");
      setOptions(data.messages.filter((m) => m.length <= GIFT_MESSAGE_MAX));
      setSource(data.source ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  const sel = "w-full bg-transparent border-b border-sand py-2 text-sm focus:border-gold focus:outline-none";

  return (
    <div className="mt-3">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="text-[11px] uppercase tracking-[0.18em] text-gold hover:text-espresso">
        {open ? "Close message writer" : "✦ Write it for me with AI"}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 border border-sand bg-alabaster p-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="label-luxe">Occasion</span>
                  <select className={sel} value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                    {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="label-luxe">They are my</span>
                  <select className={sel} value={relation} onChange={(e) => setRelation(e.target.value)}>
                    {RELATIONS.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="label-luxe">Tone</span>
                  <select className={sel} value={tone} onChange={(e) => setTone(e.target.value as (typeof TONES)[number])}>
                    {TONES.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </label>
              </div>
              <button type="button" onClick={generate} disabled={pending} className="btn-ghost mt-5 !py-2.5">
                {pending ? "Writing…" : options.length ? "Write three more" : "Write three options"}
              </button>
              {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
              {options.length > 0 && (
                <ul className="mt-5 space-y-3" aria-live="polite">
                  {options.map((m, i) => (
                    <motion.li key={m} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="flex items-start gap-4 border-l-2 border-gold/60 bg-ivory/70 p-4">
                      <p className="flex-1 font-display text-lg leading-snug">{m}</p>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <span className="price text-[10px] text-taupe">{m.length}/{GIFT_MESSAGE_MAX}</span>
                        <button type="button" onClick={() => onApply(m)} className="text-[11px] uppercase tracking-[0.18em] underline underline-offset-4 hover:text-gold">Use this</button>
                      </div>
                    </motion.li>
                  ))}
                </ul>
              )}
              {source && (
                <p className="mt-3 text-[10px] uppercase tracking-[0.2em] text-taupe">
                  {source === "local" ? "Suggested from our template library (AI unavailable)" : "AI-generated suggestions. Please review before sending."}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
