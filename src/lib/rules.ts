// Single source of truth for business rules. Safe to import from client and server.
export const MIN_ITEMS = 3;
export const MAX_ITEMS = 6;
export const GIFT_MESSAGE_MAX = 200;
export const MAX_RECIPIENTS = 5;
export const FREE_DELIVERY_THRESHOLD = 2500; // INR, per recipient
export const DELIVERY_FEE = 149; // INR, per recipient below threshold
export const SUMMARY_MIN_REVIEWS = 3;

export function deliveryFeeFor(perRecipientSubtotal: number): number {
  return perRecipientSubtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
}

export function customHamperPrice(boxPrice: number, itemPrices: number[]): number {
  return boxPrice + itemPrices.reduce((sum, p) => sum + p, 0);
}

export function itemCountError(count: number): string | null {
  if (count < MIN_ITEMS) return `Choose at least ${MIN_ITEMS} items (you have ${count}).`;
  if (count > MAX_ITEMS) return `A box holds at most ${MAX_ITEMS} items (you have ${count}).`;
  return null;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export const OCCASIONS = [
  "Birthday", "Anniversary", "Wedding", "Diwali", "Christmas",
  "Thank You", "Corporate", "New Baby", "Get Well", "Just Because",
] as const;

export const HAMPER_CATEGORIES = ["Chocolate", "Tea & Coffee", "Gourmet", "Wellness", "Home", "Celebration"] as const;

export const ITEM_CATEGORIES = [
  "Chocolates", "Tea & Coffee", "Pantry", "Bakery & Sweets", "Candles & Home", "Wellness", "Bar & Florals",
] as const;

export function unsplash(id: string, w = 1200): string {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
}
