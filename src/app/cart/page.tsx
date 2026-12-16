import type { Metadata } from "next";
import { requireUser } from "@/lib/guards";
import { CartPageClient } from "./CartPageClient";

export const metadata: Metadata = { title: "Your bag" };

export default async function CartPage() {
  await requireUser("/cart");
  return (
    <section className="container-luxe pt-14">
      <p className="eyebrow">Shopping bag</p>
      <h1 className="mt-3 text-6xl">Your bag</h1>
      <CartPageClient />
    </section>
  );
}
