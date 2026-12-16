// Zod schemas shared by client forms and server routes. The server always re-validates.
import { z } from "zod";
import { GIFT_MESSAGE_MAX, MAX_ITEMS, MAX_RECIPIENTS, MIN_ITEMS } from "./rules";

const id = z.string().min(1).max(64);

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(160),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Include a letter")
    .regex(/[0-9]/, "Include a number"),
});

export const customHamperSchema = z.object({
  boxTypeId: id,
  itemIds: z
    .array(id)
    .min(MIN_ITEMS, `Choose at least ${MIN_ITEMS} items`)
    .max(MAX_ITEMS, `A box holds at most ${MAX_ITEMS} items`)
    .refine((ids) => new Set(ids).size === ids.length, "Each item can only be added once"),
  name: z.string().trim().max(60).optional(),
});

export const addToCartSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("READY"), hamperId: id, quantity: z.number().int().min(1).max(10).default(1) }),
  customHamperSchema.extend({ kind: z.literal("CUSTOM"), quantity: z.number().int().min(1).max(10).default(1) }),
]);

export const updateCartSchema = z.object({ cartItemId: id, quantity: z.number().int().min(1).max(10) });

export const giftMessageSchema = z
  .string()
  .trim()
  .max(GIFT_MESSAGE_MAX, `Gift message must be ${GIFT_MESSAGE_MAX} characters or fewer`);

function tomorrowISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export const pincodeSchema = z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit pincode");
export const phoneSchema = z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number");

export const recipientSchema = z.object({
  name: z.string().trim().min(2, "Recipient name is required").max(80),
  phone: phoneSchema,
  line1: z.string().trim().min(4, "Address is required").max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().max(80).optional().or(z.literal("")),
  pincode: pincodeSchema,
  deliveryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a delivery date")
    .refine((d) => d >= tomorrowISO(), "Delivery date must be tomorrow or later"),
  giftMessage: giftMessageSchema.default(""),
});

export const billingSchema = z.object({
  name: z.string().trim().min(2, "Your name is required").max(80),
  line1: z.string().trim().min(4, "Address is required").max(160),
  city: z.string().trim().min(2, "City is required").max(80),
  pincode: pincodeSchema,
});

export const paymentSchema = z.object({
  cardNumber: z.string().transform((s) => s.replace(/\s+/g, "")).pipe(z.string().regex(/^\d{16}$/, "Card number must be 16 digits")),
  expiry: z.string().trim().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Use MM/YY"),
  cvc: z.string().trim().regex(/^\d{3}$/, "3-digit CVC"),
  nameOnCard: z.string().trim().min(2).max(80),
});

export const checkoutSchema = z.object({
  billing: billingSchema,
  recipients: z
    .array(recipientSchema)
    .min(1, "Add at least one recipient")
    .max(MAX_RECIPIENTS, `You can send to at most ${MAX_RECIPIENTS} recipients`),
  payment: paymentSchema,
});

export const reviewSchema = z.object({
  hamperId: id,
  rating: z.number().int().min(1, "Rating must be 1–5").max(5, "Rating must be 1–5"),
  body: z.string().trim().min(10, "Tell us a little more (10+ characters)").max(1000),
});

export const reminderSchema = z.object({
  title: z.string().trim().min(1, "Give it a name").max(80),
  occasion: z.string().trim().min(1).max(40),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
  recurring: z.boolean().default(true),
  notes: z.string().trim().max(200).optional().or(z.literal("")),
});

export const giftMessageRequestSchema = z.object({
  occasion: z.string().trim().min(2).max(40),
  relation: z.string().trim().min(2).max(40),
  tone: z.enum(["Warm", "Playful", "Formal", "Poetic", "Heartfelt", "Witty"]),
  recipientName: z.string().trim().max(40).optional(),
});

// Admin
const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only").max(80);
const imageUrl = z
  .string()
  .trim()
  .url()
  .refine((u) => u.startsWith("https://images.unsplash.com/"), "Image must be an https://images.unsplash.com URL");
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour");
const price = z.coerce.number().int("Whole rupees only").min(1).max(1_000_000);

export const adminHamperSchema = z.object({
  slug,
  name: z.string().trim().min(2).max(100),
  tagline: z.string().trim().min(2).max(140),
  description: z.string().trim().min(10).max(2000),
  price,
  imageUrl,
  category: z.string().trim().min(2).max(40),
  occasions: z.array(z.string().trim().min(2).max(40)).max(10),
  featured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  itemIds: z.array(id).min(1, "Include at least one item").max(12),
});

export const adminItemSchema = z.object({
  slug,
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(5).max(600),
  category: z.string().trim().min(2).max(40),
  price,
  imageUrl,
  shape: z.enum(["BOX", "JAR", "TIN", "BAR", "BOTTLE", "CANDLE", "POUCH"]),
  accentHex: hex,
  isActive: z.boolean().default(true),
});

export const adminBoxSchema = z.object({
  slug,
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(5).max(600),
  material: z.string().trim().min(2).max(120),
  price,
  imageUrl,
  colorHex: hex,
  accentHex: hex,
  isActive: z.boolean().default(true),
});

export const adminOrderStatusSchema = z.object({
  status: z.enum(["PENDING_PAYMENT", "PAID", "PREPARING", "DISPATCHED", "DELIVERED", "CANCELLED"]),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type RecipientInput = z.input<typeof recipientSchema>;
