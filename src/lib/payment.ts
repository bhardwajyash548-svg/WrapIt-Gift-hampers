import "server-only";
import { randomBytes } from "node:crypto";

// Simulated payment gateway. No real money moves and full card numbers are never stored.
export const TEST_CARD_SUCCESS = "4242424242424242";
export const TEST_CARD_DECLINE = "4000000000000002";

function luhn(num: string): boolean {
  let sum = 0;
  for (let i = 0; i < num.length; i++) {
    let d = Number(num[num.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export type PaymentResult = { ok: true; ref: string; last4: string } | { ok: false; reason: string };

export async function simulateCharge(card: { cardNumber: string; expiry: string }, amount: number): Promise<PaymentResult> {
  if (!luhn(card.cardNumber)) return { ok: false, reason: "That card number doesn't look right." };
  const [mm, yy] = card.expiry.split("/").map(Number) as [number, number];
  const now = new Date();
  const expEnd = new Date(2000 + yy, mm, 1); // first day of the month after expiry
  if (expEnd <= now) return { ok: false, reason: "This card has expired." };
  if (amount <= 0) return { ok: false, reason: "Nothing to charge." };
  await new Promise((r) => setTimeout(r, 700)); // realistic processing delay
  if (card.cardNumber === TEST_CARD_DECLINE) return { ok: false, reason: "Your bank declined this payment (test decline card)." };
  return { ok: true, ref: `pay_sim_${randomBytes(9).toString("hex")}`, last4: card.cardNumber.slice(-4) };
}
