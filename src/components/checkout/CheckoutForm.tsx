"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useCart } from "@/components/cart/CartContext";
import { deliveryFeeFor, formatINR, GIFT_MESSAGE_MAX, MAX_RECIPIENTS } from "@/lib/rules";
import { checkoutSchema, type RecipientInput } from "@/lib/validation";
import { GiftMessageWriter } from "./GiftMessageWriter";
import { LocationButton } from "./useLocationFill";

type Billing = { name: string; line1: string; city: string; pincode: string };
type Recipient = Required<Omit<RecipientInput, "line2" | "state">> & { line2: string; state: string; key: string };

function tomorrow(offset = 2): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}
const minDate = () => tomorrow(1);

function blankRecipient(): Recipient {
  return { key: crypto.randomUUID(), name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", deliveryDate: tomorrow(2), giftMessage: "" };
}

function formatCard(v: string) {
  return v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}
function formatExpiry(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

export function CheckoutForm({ subtotal, lineCount, buyerName }: { subtotal: number; lineCount: number; buyerName: string }) {
  const router = useRouter();
  const { refresh } = useCart();
  const [billing, setBilling] = useState<Billing>({ name: buyerName, line1: "", city: "", pincode: "" });
  const [recipients, setRecipients] = useState<Recipient[]>([blankRecipient()]);
  const [card, setCard] = useState({ nameOnCard: "", cardNumber: "", expiry: "", cvc: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const fee = deliveryFeeFor(subtotal);
  const perRecipient = subtotal + fee;
  const total = perRecipient * recipients.length;

  const setR = (i: number, patch: Partial<Recipient>) => setRecipients((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const err = (k: string) => errors[k];

  const payload = useMemo(
    () => ({
      billing,
      recipients: recipients.map(({ key: _key, ...r }) => r),
      payment: card,
    }),
    [billing, recipients, card],
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = checkoutSchema.safeParse(payload);
    if (!parsed.success) {
      const fe: Record<string, string> = {};
      for (const i of parsed.error.issues) fe[i.path.join(".")] ??= i.message;
      setErrors(fe);
      setFormError("Please check the highlighted fields.");
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    setErrors({});
    setPaying(true);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
      const data = (await res.json()) as { orderId?: string; error?: string; fieldErrors?: Record<string, string> };
      if (!res.ok || !data.orderId) {
        setPaying(false);
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setFormError(data.error ?? "Payment could not be completed.");
        return;
      }
      await refresh();
      router.replace(`/orders/${data.orderId}?placed=1`);
    } catch {
      setPaying(false);
      setFormError("Network error. You have not been charged. Please try again.");
    }
  }

  const input = (id: string, label: string, value: string, onChange: (v: string) => void, opts: { type?: string; autoComplete?: string; inputMode?: "numeric" | "tel" | "text"; maxLength?: number; min?: string; placeholder?: string } = {}) => (
    <div>
      <label htmlFor={id} className="label-luxe">{label}</label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type={opts.type ?? "text"}
        autoComplete={opts.autoComplete}
        inputMode={opts.inputMode}
        maxLength={opts.maxLength}
        min={opts.min}
        placeholder={opts.placeholder}
        className="field"
        aria-invalid={!!err(id)}
        aria-describedby={err(id) ? `${id}-e` : undefined}
      />
      {err(id) && <p id={`${id}-e`} className="mt-1 text-xs text-danger">{err(id)}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-14">
        {/* Billing */}
        <section aria-labelledby="billing-h">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">01</p>
              <h2 id="billing-h" className="mt-1 text-4xl">Your details</h2>
              <p className="mt-1 text-sm text-taupe">Your billing address. Recipients can be elsewhere.</p>
            </div>
            <LocationButton onFill={(g) => setBilling((b) => ({ ...b, city: g.city || b.city, pincode: g.pincode || b.pincode }))} />
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {input("billing.name", "Full name", billing.name, (v) => setBilling({ ...billing, name: v }), { autoComplete: "name" })}
            {input("billing.line1", "Address", billing.line1, (v) => setBilling({ ...billing, line1: v }), { autoComplete: "street-address" })}
            {input("billing.city", "City", billing.city, (v) => setBilling({ ...billing, city: v }), { autoComplete: "address-level2" })}
            {input("billing.pincode", "Pincode", billing.pincode, (v) => setBilling({ ...billing, pincode: v.replace(/\D/g, "").slice(0, 6) }), { inputMode: "numeric", autoComplete: "postal-code" })}
          </div>
        </section>

        {/* Recipients */}
        <section aria-labelledby="rec-h">
          <p className="eyebrow">02</p>
          <h2 id="rec-h" className="mt-1 text-4xl">Who is it for?</h2>
          <p className="mt-1 text-sm text-taupe">Send the same bag to up to {MAX_RECIPIENTS} addresses. Each recipient gets everything in your bag and their own card.</p>
          <AnimatePresence initial={false}>
            {recipients.map((r, i) => {
              const p = `recipients.${i}`;
              return (
                <motion.fieldset
                  key={r.key}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-8 overflow-hidden border border-sand bg-ivory/40"
                >
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <legend className="font-display text-2xl">Recipient {i + 1}</legend>
                      <div className="flex items-center gap-5">
                        <LocationButton onFill={(g) => setR(i, { city: g.city || r.city, pincode: g.pincode || r.pincode, state: g.state || r.state })} />
                        {recipients.length > 1 && (
                          <button type="button" onClick={() => setRecipients((rs) => rs.filter((x) => x.key !== r.key))} className="text-[11px] uppercase tracking-[0.18em] text-taupe hover:text-danger">
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="mt-5 grid gap-6 sm:grid-cols-2">
                      {input(`${p}.name`, "Recipient name", r.name, (v) => setR(i, { name: v }))}
                      {input(`${p}.phone`, "Mobile number", r.phone, (v) => setR(i, { phone: v.replace(/\D/g, "").slice(0, 10) }), { inputMode: "tel", placeholder: "10 digits" })}
                      {input(`${p}.line1`, "Address line 1", r.line1, (v) => setR(i, { line1: v }))}
                      {input(`${p}.line2`, "Address line 2 (optional)", r.line2, (v) => setR(i, { line2: v }))}
                      {input(`${p}.city`, "City", r.city, (v) => setR(i, { city: v }))}
                      {input(`${p}.pincode`, "Pincode", r.pincode, (v) => setR(i, { pincode: v.replace(/\D/g, "").slice(0, 6) }), { inputMode: "numeric" })}
                      {input(`${p}.state`, "State (optional)", r.state, (v) => setR(i, { state: v }))}
                      {input(`${p}.deliveryDate`, "Delivery date", r.deliveryDate, (v) => setR(i, { deliveryDate: v }), { type: "date", min: minDate() })}
                    </div>
                    <div className="mt-6">
                      <div className="flex items-baseline justify-between">
                        <label htmlFor={`${p}.giftMessage`} className="label-luxe">Gift message</label>
                        <span className={`price text-xs ${r.giftMessage.length > GIFT_MESSAGE_MAX ? "text-danger" : "text-taupe"}`} aria-live="polite">
                          {r.giftMessage.length}/{GIFT_MESSAGE_MAX}
                        </span>
                      </div>
                      <textarea
                        id={`${p}.giftMessage`}
                        rows={3}
                        value={r.giftMessage}
                        onChange={(e) => setR(i, { giftMessage: e.target.value })}
                        className="field resize-none font-display text-lg"
                        placeholder="A few words for the card…"
                        aria-invalid={!!err(`${p}.giftMessage`) || r.giftMessage.length > GIFT_MESSAGE_MAX}
                        aria-describedby={`${p}.giftMessage-e`}
                      />
                      {(err(`${p}.giftMessage`) || r.giftMessage.length > GIFT_MESSAGE_MAX) && (
                        <p id={`${p}.giftMessage-e`} className="mt-1 text-xs text-danger">
                          {err(`${p}.giftMessage`) ?? `Gift message must be ${GIFT_MESSAGE_MAX} characters or fewer (${r.giftMessage.length - GIFT_MESSAGE_MAX} over).`}
                        </p>
                      )}
                      <GiftMessageWriter recipientName={r.name} onApply={(m) => setR(i, { giftMessage: m })} />
                    </div>
                  </div>
                </motion.fieldset>
              );
            })}
          </AnimatePresence>
          {err("recipients") && <p className="mt-3 text-sm text-danger">{err("recipients")}</p>}
          <button
            type="button"
            onClick={() => setRecipients((rs) => (rs.length < MAX_RECIPIENTS ? [...rs, blankRecipient()] : rs))}
            disabled={recipients.length >= MAX_RECIPIENTS}
            className="btn-ghost mt-6"
          >
            {recipients.length >= MAX_RECIPIENTS ? `Maximum ${MAX_RECIPIENTS} recipients` : "+ Add another recipient"}
          </button>
        </section>

        {/* Payment */}
        <section aria-labelledby="pay-h">
          <p className="eyebrow">03</p>
          <h2 id="pay-h" className="mt-1 text-4xl">Payment</h2>
          <div className="mt-3 border-l-2 border-gold bg-ivory px-4 py-3 text-sm text-taupe">
            <strong className="font-medium text-espresso">Simulated payment. No real money is charged.</strong> Use test card{" "}
            <button type="button" className="price underline underline-offset-2" onClick={() => setCard((c) => ({ ...c, cardNumber: "4242 4242 4242 4242" }))}>4242 4242 4242 4242</button>{" "}
            with any future expiry and any CVC. Card <span className="price">4000 0000 0000 0002</span> simulates a decline.
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {input("payment.nameOnCard", "Name on card", card.nameOnCard, (v) => setCard({ ...card, nameOnCard: v }), { autoComplete: "cc-name" })}
            {input("payment.cardNumber", "Card number", card.cardNumber, (v) => setCard({ ...card, cardNumber: formatCard(v) }), { inputMode: "numeric", autoComplete: "cc-number", placeholder: "4242 4242 4242 4242" })}
            {input("payment.expiry", "Expiry (MM/YY)", card.expiry, (v) => setCard({ ...card, expiry: formatExpiry(v) }), { inputMode: "numeric", autoComplete: "cc-exp", placeholder: "12/29" })}
            {input("payment.cvc", "CVC", card.cvc, (v) => setCard({ ...card, cvc: v.replace(/\D/g, "").slice(0, 3) }), { inputMode: "numeric", autoComplete: "cc-csc", placeholder: "123" })}
          </div>
        </section>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="card p-7">
          <p className="eyebrow">Order summary</p>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><dt>Bag ({lineCount} line{lineCount === 1 ? "" : "s"})</dt><dd className="price">{formatINR(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery per recipient</dt><dd className="price">{fee === 0 ? "Complimentary" : formatINR(fee)}</dd></div>
            <div className="flex justify-between border-t border-sand pt-3"><dt>Per recipient</dt><dd className="price">{formatINR(perRecipient)}</dd></div>
            <div className="flex justify-between"><dt>Recipients</dt><dd className="price">× {recipients.length}</dd></div>
          </dl>
          <div className="mt-5 flex items-baseline justify-between border-t border-espresso pt-5">
            <span className="eyebrow">Total</span>
            <motion.span key={total} initial={{ opacity: 0.3, y: -4 }} animate={{ opacity: 1, y: 0 }} className="price font-display text-4xl">{formatINR(total)}</motion.span>
          </div>
          {formError && <p role="alert" className="mt-4 text-sm text-danger">{formError}</p>}
          <button type="submit" disabled={paying} className="btn-primary mt-6 w-full">
            {paying ? "Processing payment…" : `Pay ${formatINR(total)}`}
          </button>
          <p className="mt-3 text-center text-[11px] text-taupe">Totals are re-checked on our server before payment.</p>
        </div>
      </aside>

      <AnimatePresence>
        {paying && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-alabaster/85 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status" aria-live="assertive">
            <div className="text-center">
              <motion.div className="mx-auto h-14 w-14 rounded-full border-2 border-sand border-t-gold" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} />
              <p className="mt-6 font-display text-3xl">Authorising payment…</p>
              <p className="mt-2 text-sm text-taupe">Simulated gateway. Please don&apos;t close this window.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
