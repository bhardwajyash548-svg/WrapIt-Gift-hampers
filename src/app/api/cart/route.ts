import { NextResponse } from "next/server";
import { getCart } from "@/lib/cart";
import { db } from "@/lib/db";
import { apiUser } from "@/lib/guards";
import { badRequest, readJson, zodError } from "@/lib/http";
import { itemCountError } from "@/lib/rules";
import { addToCartSchema, updateCartSchema } from "@/lib/validation";

export async function GET() {
  const { user, error } = await apiUser();
  if (error) return error;
  return NextResponse.json(await getCart(user.id));
}

export async function POST(req: Request) {
  const { user, error } = await apiUser();
  if (error) return error;
  const parsed = addToCartSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const input = parsed.data;

  if (input.kind === "READY") {
    const hamper = await db.hamper.findFirst({ where: { id: input.hamperId, isActive: true }, select: { id: true } });
    if (!hamper) return badRequest("This hamper is no longer available.");
    const existing = await db.cartItem.findFirst({ where: { userId: user.id, kind: "READY", hamperId: hamper.id } });
    if (existing) {
      await db.cartItem.update({ where: { id: existing.id }, data: { quantity: Math.min(10, existing.quantity + input.quantity) } });
    } else {
      await db.cartItem.create({ data: { userId: user.id, kind: "READY", hamperId: hamper.id, quantity: input.quantity } });
    }
  } else {
    // Business rule re-enforced server-side: 1 box + 3–6 distinct, active items.
    const countErr = itemCountError(input.itemIds.length);
    if (countErr) return badRequest(countErr);
    const [box, found] = await Promise.all([
      db.boxType.findFirst({ where: { id: input.boxTypeId, isActive: true } }),
      db.item.findMany({ where: { id: { in: input.itemIds }, isActive: true }, select: { id: true } }),
    ]);
    if (!box) return badRequest("Please choose an available box.");
    if (found.length !== input.itemIds.length) return badRequest("One or more items are unavailable.");
    await db.cartItem.create({
      data: {
        userId: user.id,
        kind: "CUSTOM",
        boxTypeId: box.id,
        quantity: input.quantity,
        customName: input.name || null,
        components: { create: input.itemIds.map((itemId, slot) => ({ itemId, slot })) },
      },
    });
  }
  return NextResponse.json(await getCart(user.id), { status: 201 });
}

export async function PATCH(req: Request) {
  const { user, error } = await apiUser();
  if (error) return error;
  const parsed = updateCartSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const res = await db.cartItem.updateMany({
    where: { id: parsed.data.cartItemId, userId: user.id },
    data: { quantity: parsed.data.quantity },
  });
  if (res.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(await getCart(user.id));
}

export async function DELETE(req: Request) {
  const { user, error } = await apiUser();
  if (error) return error;
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return badRequest("Missing id");
  await db.cartItem.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json(await getCart(user.id));
}
