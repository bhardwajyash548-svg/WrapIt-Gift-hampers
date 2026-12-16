import "server-only";
import { db } from "./db";
import { customHamperPrice, itemCountError } from "./rules";

export type CartLine = {
  id: string;
  kind: "READY" | "CUSTOM";
  name: string;
  href: string | null;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  components: Array<{ name: string; price: number }>;
  available: boolean;
};

export type CartView = { lines: CartLine[]; subtotal: number; count: number };

/** Loads a user's cart and prices every line from current DB prices (never from the client). */
export async function getCart(userId: string): Promise<CartView> {
  const rows = await db.cartItem.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      hamper: { include: { items: { include: { item: true } } } },
      boxType: true,
      components: { include: { item: true }, orderBy: { slot: "asc" } },
    },
  });

  const lines: CartLine[] = rows.map((row) => {
    if (row.kind === "READY" && row.hamper) {
      const h = row.hamper;
      return {
        id: row.id,
        kind: "READY",
        name: h.name,
        href: `/hampers/${h.slug}`,
        imageUrl: h.imageUrl,
        unitPrice: h.price,
        quantity: row.quantity,
        lineTotal: h.price * row.quantity,
        components: h.items.map((hi) => ({ name: hi.item.name, price: hi.item.price })),
        available: h.isActive,
      };
    }
    const box = row.boxType;
    const comps = row.components.map((c) => c.item);
    const unit = customHamperPrice(box?.price ?? 0, comps.map((c) => c.price));
    const valid = !!box && box.isActive && comps.every((c) => c.isActive) && itemCountError(comps.length) === null;
    return {
      id: row.id,
      kind: "CUSTOM",
      name: row.customName || `Bespoke hamper · ${box?.name ?? "Box"}`,
      href: null,
      imageUrl: box?.imageUrl ?? comps[0]?.imageUrl ?? "",
      unitPrice: unit,
      quantity: row.quantity,
      lineTotal: unit * row.quantity,
      components: [
        ...(box ? [{ name: box.name, price: box.price }] : []),
        ...comps.map((c) => ({ name: c.name, price: c.price })),
      ],
      available: valid,
    };
  });

  return {
    lines,
    subtotal: lines.reduce((s, l) => s + l.lineTotal, 0),
    count: lines.reduce((s, l) => s + l.quantity, 0),
  };
}
