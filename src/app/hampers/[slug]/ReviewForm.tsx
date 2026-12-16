"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { reviewSchema } from "@/lib/validation";

export function ReviewForm({ hamperId, existing }: { hamperId: string; existing?: { rating: number; body: string } }) {
  const router = useRouter();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(existing?.body ?? "");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = reviewSchema.safeParse({ hamperId, rating, body });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Please check your review.");
    setPending(true);
    setError(null);
    const res = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
    setPending(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return setError(data.error ?? "Couldn't save your review.");
    }
    setDone(true);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card p-8">
      <p className="eyebrow">{existing ? "Update your review" : "Write a review"}</p>
      <fieldset className="mt-4">
        <legend className="label-luxe">Your rating</legend>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only peer" />
              <span className="sr-only">{n} star{n > 1 ? "s" : ""}</span>
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden className={`transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold ${(hover || rating) >= n ? "text-gold" : "text-sand"}`}>
                <path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.5 6.6-.8z" />
              </svg>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-6">
        <label htmlFor="review-body" className="label-luxe">Your review</label>
        <textarea id="review-body" rows={4} maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} className="field resize-none" placeholder="How was the packing, the delivery, the contents?" />
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {done && <p role="status" className="mt-3 text-sm text-gold">Thank you. Your review has been saved.</p>}
      <button className="btn-primary mt-6" disabled={pending}>{pending ? "Saving…" : existing ? "Update review" : "Post review"}</button>
    </form>
  );
}
