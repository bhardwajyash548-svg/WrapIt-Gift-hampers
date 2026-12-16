import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getCart } from "@/lib/cart";
import { requireUser } from "@/lib/guards";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const cart = await getCart(user.id);

  if (cart.lines.length === 0) {
    // Empty-cart checkout is blocked here and again in POST /api/checkout.
    return (
      <section className="container-luxe flex min-h-[50vh] flex-col items-center justify-center pt-14 text-center">
        <p className="eyebrow">Checkout</p>
        <h1 className="mt-3 text-5xl">Your bag is empty</h1>
        <p className="mt-3 text-taupe">Add a hamper before checking out.</p>
        <Link href="/hampers" className="btn-primary mt-8">Browse hampers</Link>
      </section>
    );
  }

  return (
    <section className="container-luxe pt-14">
      <p className="eyebrow">Checkout</p>
      <h1 className="mt-3 text-6xl">Almost wrapped</h1>
      <div className="mt-12">
        <CheckoutForm subtotal={cart.subtotal} lineCount={cart.lines.length} buyerName={user.name} />
      </div>
    </section>
  );
}
