"use client";

import Link from "next/link";
import { CartLines } from "@/components/cart/CartLines";
import { useCart } from "@/components/cart/CartContext";
import { deliveryFeeFor, formatINR, FREE_DELIVERY_THRESHOLD } from "@/lib/rules";

export function CartPageClient() {
  const { cart } = useCart();
  if (!cart) return <p className="mt-16 text-taupe">Loading your bag…</p>;
  const empty = cart.lines.length === 0;
  const fee = deliveryFeeFor(cart.subtotal);
  const blocked = empty || cart.lines.some((l) => !l.available);

  return (
    <div className="mt-12 grid gap-14 lg:grid-cols-[1.6fr_1fr]">
      <div>
        {empty ? (
          <div className="border border-dashed border-sand py-24 text-center">
            <p className="font-display text-4xl">Your bag is empty</p>
            <p className="mt-3 text-taupe">Checkout opens once there&apos;s something inside.</p>
            <div className="mt-8 flex justify-center gap-3">
              <Link href="/hampers" className="btn-primary">Browse hampers</Link>
              <Link href="/build" className="btn-ghost">Build your own</Link>
            </div>
          </div>
        ) : (
          <CartLines />
        )}
      </div>
      <aside className="card h-fit p-7">
        <p className="eyebrow">Summary</p>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="price">{formatINR(cart.subtotal)}</dd></div>
          <div className="flex justify-between">
            <dt>Delivery (per recipient)</dt>
            <dd className="price">{empty ? "—" : fee === 0 ? "Complimentary" : formatINR(fee)}</dd>
          </div>
        </dl>
        {!empty && fee > 0 && <p className="mt-3 text-xs text-taupe">Add {formatINR(FREE_DELIVERY_THRESHOLD - cart.subtotal)} more for complimentary delivery.</p>}
        <p className="mt-3 text-xs text-taupe">Sending to several people? Add up to five recipients at checkout.</p>
        {blocked ? (
          <button className="btn-primary mt-6 w-full" disabled aria-describedby="checkout-blocked">Checkout</button>
        ) : (
          <Link href="/checkout" className="btn-primary mt-6 w-full">Checkout</Link>
        )}
        {blocked && (
          <p id="checkout-blocked" className="mt-3 text-center text-xs text-danger">
            {empty ? "Your bag is empty, so checkout is unavailable." : "Remove unavailable items to continue."}
          </p>
        )}
      </aside>
    </div>
  );
}
