import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getCart } from "@/lib/cart";
import { db } from "@/lib/db";
import { apiUser } from "@/lib/guards";
import { badRequest, readJson, zodError } from "@/lib/http";
import { simulateCharge } from "@/lib/payment";
import { rateLimit } from "@/lib/rate-limit";
import { deliveryFeeFor } from "@/lib/rules";
import { checkoutSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const { user, error } = await apiUser();
  if (error) return error;
  if (!rateLimit(`checkout:${user.id}`, 8, 60_000)) {
    return NextResponse.json({ error: "Too many attempts — please wait a minute." }, { status: 429 });
  }

  const parsed = checkoutSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const { billing, recipients, payment } = parsed.data;

  const cart = await getCart(user.id);
  if (cart.lines.length === 0) return badRequest("Your cart is empty — add a hamper before checking out.");
  if (cart.lines.some((l) => !l.available)) return badRequest("Some items in your cart are no longer available. Please review your cart.");

  // Totals are computed here from DB prices. Each recipient receives the full cart.
  const perRecipientSubtotal = cart.subtotal;
  const deliveryFeeEach = deliveryFeeFor(perRecipientSubtotal);
  const perRecipientTotal = perRecipientSubtotal + deliveryFeeEach;
  const total = perRecipientTotal * recipients.length;

  const charge = await simulateCharge(payment, total);
  if (!charge.ok) return NextResponse.json({ error: charge.reason }, { status: 402 });

  const number = `WI-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${randomBytes(3).toString("hex").toUpperCase()}`;

  const order = await db.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        number,
        userId: user.id,
        status: "PAID",
        billingName: billing.name,
        billingLine1: billing.line1,
        billingCity: billing.city,
        billingPincode: billing.pincode,
        perRecipientTotal,
        deliveryFeeEach,
        total,
        paymentRef: charge.ref,
        cardLast4: charge.last4,
        paidAt: new Date(),
        lines: {
          create: cart.lines.map((l) => ({
            kind: l.kind,
            name: l.name,
            imageUrl: l.imageUrl,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
            components: l.components,
          })),
        },
        recipients: {
          create: recipients.map((r) => ({
            name: r.name,
            phone: r.phone,
            line1: r.line1,
            line2: r.line2 || null,
            city: r.city,
            state: r.state || null,
            pincode: r.pincode,
            deliveryDate: new Date(`${r.deliveryDate}T00:00:00.000Z`),
            giftMessage: r.giftMessage,
            subtotal: perRecipientSubtotal,
            deliveryFee: deliveryFeeEach,
          })),
        },
      },
      select: { id: true },
    });
    await tx.cartItem.deleteMany({ where: { userId: user.id } });
    return created;
  });

  return NextResponse.json({ orderId: order.id, number }, { status: 201 });
}
