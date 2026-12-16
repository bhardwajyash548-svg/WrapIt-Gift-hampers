import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { GIFT_MESSAGE_MAX } from "./rules";

/**
 * AI helpers. The key is read only from server env (never exposed to the client).
 *   GEMINI_API_KEY set → Google Gemini (JSON output constrained by a schema)
 *   not set / error    → deterministic local fallback (clearly labelled as non-AI in the UI)
 * All model output is re-validated (shape + length) before it reaches the client.
 */

export type AiSource = "gemini" | "local";

// Primary model, then a fast fallback if the primary is overloaded (503), rate-limited (429) or retired (404).
const GEMINI_MODELS = [process.env.GEMINI_MODEL || "gemini-3.5-flash", "gemini-flash-lite-latest"].filter(
  (m, i, all) => all.indexOf(m) === i,
);

export function aiProvider(): AiSource {
  return process.env.GEMINI_API_KEY ? "gemini" : "local";
}

let gemini: GoogleGenAI | null = null;
function client(): GoogleGenAI {
  // One retry per model; we fall through to the next model instead of waiting on long backoffs.
  gemini ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { retryOptions: { attempts: 2 } } });
  return gemini;
}

async function geminiJson<T extends z.ZodType>(schema: T, system: string, prompt: string): Promise<z.infer<T> | null> {
  let lastError: unknown;
  for (const [i, model] of GEMINI_MODELS.entries()) {
    try {
      // Give the primary model a shorter window so a busy model doesn't stall the user.
      return await geminiJsonWith(model, schema, system, prompt, i === 0 ? 12_000 : 20_000);
    } catch (err) {
      lastError = err;
      console.warn(`[ai] ${model} unavailable, trying next:`, err instanceof Error ? err.message.slice(0, 120) : "error");
    }
  }
  throw lastError;
}

async function geminiJsonWith<T extends z.ZodType>(model: string, schema: T, system: string, prompt: string, timeoutMs: number): Promise<z.infer<T> | null> {
  const response = await client().models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction: system,
      responseMimeType: "application/json",
      responseJsonSchema: z.toJSONSchema(schema),
      abortSignal: AbortSignal.timeout(timeoutMs),
    },
  });
  const text = response.text;
  if (!text) return null;
  const parsed = schema.safeParse(JSON.parse(text));
  return parsed.success ? parsed.data : null;
}

async function generateJson<T extends z.ZodType>(schema: T, name: string, system: string, prompt: string) {
  if (aiProvider() === "gemini") {
    try {
      return { data: await geminiJson(schema, system, prompt), source: "gemini" as const };
    } catch (err) {
      // Log the failure type only — never the key or full request.
      console.error(`[ai] gemini ${name} failed:`, err instanceof Error ? err.message.slice(0, 200) : "unknown error");
    }
  }
  return { data: null, source: "local" as const };
}

/* ---------------------------------- Gift messages ---------------------------------- */

const giftMessagesSchema = z.object({ messages: z.array(z.string()) });

export type GiftMessageInput = { occasion: string; relation: string; tone: string; recipientName?: string };

function clampMessage(m: string): string {
  const clean = m.replace(/\s+/g, " ").trim().replace(/^["“]|["”]$/g, "");
  if (clean.length <= GIFT_MESSAGE_MAX) return clean;
  const cut = clean.slice(0, GIFT_MESSAGE_MAX - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:\-–]$/, "") + "…";
}

function localGiftMessages({ occasion, relation, tone, recipientName }: GiftMessageInput): string[] {
  const to = recipientName ? `${recipientName}, ` : "";
  const r = relation.toLowerCase();
  const o = occasion.toLowerCase();
  const byTone: Record<string, string[]> = {
    Warm: [
      `${to}Happy ${o}! Sending this little box of good things to the best ${r} I know. Wish I could hand it over in person.`,
      `${to}A small hamper for a big ${o}. Thank you for being such a wonderful ${r} — enjoy every bite.`,
      `${to}Thinking of you this ${o}. May your day be as warm and generous as you are.`,
    ],
    Playful: [
      `${to}Happy ${o}! I was told hampers count as hugs. This is about 47 hugs. No sharing required.`,
      `${to}Official ${o} delivery for my favourite ${r}. Contents: treats. Calories: don't count on ${o}s.`,
      `${to}Open carefully: contains joy, chocolate and one very proud ${r}'s best wishes.`,
    ],
    Formal: [
      `${to}Warmest wishes on this ${o}. Please accept this hamper as a small token of our appreciation.`,
      `${to}With sincere regards and best wishes for your ${o}. It has been a privilege.`,
      `${to}On the occasion of your ${o}, we extend our heartfelt congratulations and gratitude.`,
    ],
    Poetic: [
      `${to}For your ${o}: a box of small delights, tied with ribbon and every good wish I could fit inside.`,
      `${to}Some days deserve a little gold. May this ${o} be one of them, dear ${r}.`,
      `${to}Unwrap slowly — each thing inside was chosen with you in mind. Happy ${o}.`,
    ],
    Heartfelt: [
      `${to}Happy ${o}. I don't say it enough, but I'm so grateful to have you as my ${r}.`,
      `${to}You make every ordinary day better. This ${o}, I hope you feel as loved as you are.`,
      `${to}From my heart to your doorstep — happy ${o}, with all my love.`,
    ],
    Witty: [
      `${to}Happy ${o}! I'd have baked something, but we both know how that ends. Enjoy the professionals' work.`,
      `${to}Roses are red, this hamper is grand, happy ${o} to the best ${r} in the land.`,
      `${to}For your ${o}, a hamper. For your patience with me as your ${r}, a lifetime supply would be fairer.`,
    ],
  };
  return (byTone[tone] ?? byTone.Warm!).map(clampMessage);
}

export async function generateGiftMessages(input: GiftMessageInput): Promise<{ messages: string[]; source: AiSource }> {
  const system =
    "You write short, tasteful gift-card messages for a luxury gift hamper boutique. " +
    `Every message must be ${GIFT_MESSAGE_MAX} characters or fewer, including spaces. ` +
    "No hashtags, no emoji, no quotation marks around the message, no placeholders like [Name].";
  const prompt =
    `Write exactly 3 distinct gift-card messages.\nOccasion: ${input.occasion}\nRelationship of recipient to sender: ${input.relation}\n` +
    `Tone: ${input.tone}\n${input.recipientName ? `Recipient's first name (you may use it): ${input.recipientName}\n` : ""}` +
    "Vary the length and structure between the three. Keep each under 180 characters to be safe.";

  const { data, source } = await generateJson(giftMessagesSchema, "gift_messages", system, prompt);
  const fromAi = (data?.messages ?? []).map(clampMessage).filter((m) => m.length >= 10);
  if (fromAi.length >= 3) return { messages: fromAi.slice(0, 3), source };
  return { messages: localGiftMessages(input), source: "local" };
}

/* ---------------------------------- Review summary ---------------------------------- */

const summarySchema = z.object({ summary: z.string(), tags: z.array(z.string()) });

export type ReviewSummaryResult = { summary: string; tags: string[]; source: AiSource };

function localSummary(reviews: Array<{ rating: number; body: string }>): ReviewSummaryResult {
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const text = reviews.map((r) => r.body.toLowerCase()).join(" ");
  const has = (...w: string[]) => w.some((x) => text.includes(x));
  const tags: string[] = [];
  if (has("packag", "packed", "presentation", "box")) tags.push("Packing: lovely");
  if (has("worth", "value", "pricey", "rupee")) tags.push(has("pricey") ? "Value: premium price" : "Value: worth it");
  if (has("on time", "early", "delivery", "arrived")) tags.push(has("extra day", "late") ? "Delivery: mostly on time" : "Delivery: on time");
  if (has("smell", "scent", "candle")) tags.push("Scent: beautiful");
  if (has("chocolate", "truffle", "tea", "cookie", "wine", "taste")) tags.push("Taste: excellent");
  while (tags.length < 3) tags.push(["Gifting: thoughtful", "Quality: premium", "Recipients: delighted"][tags.length]!);
  const mood = avg >= 4.5 ? "Customers are delighted" : avg >= 3.5 ? "Customers are largely happy" : "Customers have mixed feelings";
  return {
    summary: `${mood} with this hamper, rating it ${avg.toFixed(1)} out of 5 across ${reviews.length} reviews. Reviewers most often mention ${tags
      .slice(0, 2)
      .map((t) => t.split(":")[0]!.toLowerCase())
      .join(" and ")}.`,
    tags: tags.slice(0, 4),
    source: "local",
  };
}

export async function summarizeReviews(hamperName: string, reviews: Array<{ rating: number; body: string }>): Promise<ReviewSummaryResult> {
  const system =
    "You summarise customer reviews for a luxury gift hamper shop. Be balanced and factual: only state what reviewers said. " +
    "Write 2–3 sentences (max 400 characters total). Then give 3–4 short tags in the form 'Aspect: verdict' (e.g. 'Value: worth it', 'Packing: lovely'), each under 28 characters.";
  const prompt =
    `Product: ${hamperName}\nReviews (rating/5 — text):\n` +
    reviews.map((r, i) => `${i + 1}. ${r.rating}/5 — ${r.body.replace(/\s+/g, " ").slice(0, 600)}`).join("\n");

  const { data, source } = await generateJson(summarySchema, "review_summary", system, prompt);
  if (data) {
    const summary = data.summary.replace(/\s+/g, " ").trim().slice(0, 500);
    const tags = data.tags.map((t) => t.trim()).filter((t) => t.length > 2 && t.length <= 32).slice(0, 4);
    if (summary.length > 20 && tags.length >= 3) return { summary, tags, source };
  }
  return localSummary(reviews);
}
