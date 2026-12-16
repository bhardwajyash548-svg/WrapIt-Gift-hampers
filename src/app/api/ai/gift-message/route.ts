import { NextResponse } from "next/server";
import { generateGiftMessages } from "@/lib/ai";
import { apiUser } from "@/lib/guards";
import { readJson, zodError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { GIFT_MESSAGE_MAX } from "@/lib/rules";
import { giftMessageRequestSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const { user, error } = await apiUser();
  if (error) return error;
  if (!rateLimit(`gift:${user.id}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many requests — please wait a minute." }, { status: 429 });
  }
  const parsed = giftMessageRequestSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);

  const result = await generateGiftMessages(parsed.data);
  // Defence in depth: never return anything over the limit.
  const messages = result.messages.filter((m) => m.length <= GIFT_MESSAGE_MAX).slice(0, 3);
  return NextResponse.json({ messages, source: result.source });
}
