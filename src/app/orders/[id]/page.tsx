import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderStatus } from "@/components/OrderStatus";
import { Reveal } from "@/components/ui/Reveal";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { formatINR } from "@/lib/rules";

export const metadata: Metadata = { title: "Order details" };

export default async function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/orders/${id}`);

  // Ownership is part of the query: another user's order ID simply isn't found (404, no leak).
  const order = await db.order.findFirst({
    where: { id, userId: user.id },
    include: { lines: true, recipients: { orderBy: { deliveryDate: "asc" } } },
  });
  if (!order) notFound();

  const perRecipientSubtotal = order.perRecipientTotal - order.deliveryFeeEach;

  return (
    <section className="container-luxe pt-14">
      {sp.placed === "1" && (
        <Reveal className="mb-12 border border-gold/50 bg-ivory p-8 text-center">
          <p className="eyebrow !text-gold">Payment received</p>
          <p className="mt-2 font-display text-4xl">Thank you. Your order is being wrapped.</p>
          <p className="mt-2 text-sm text-taupe">A confirmation has been added to your order history.</p>
        </Reveal>
      )}
      <Link href="/orders" className="text-xs uppercase tracking-[0.2em] text-taupe hover:text-gold">← All orders</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Order</p>
          <h1 className="price mt-2 text-5xl">{order.number}</h1>
          <p className="mt-2 text-sm text-taupe">Placed {order.createdAt.toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}</p>
        </div>
        <OrderStatus status={order.status} />
      </div>

      <div className="mt-12 grid gap-14 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-14">
          <section>
            <h2 className="text-3xl">In each hamper delivery</h2>
            <ul className="mt-6 divide-y divide-sand border-y border-sand">
              {order.lines.map((l) => {
                const comps = (Array.isArray(l.components) ? l.components : []) as Array<{ name: string; price: number }>;
                return (
                  <li key={l.id} className="flex gap-5 py-5">
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-ivory">
                      <Image src={l.imageUrl} alt="" fill sizes="80px" className="object-cover" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between gap-4">
                        <p className="font-display text-xl">{l.name} <span className="price text-base text-taupe">× {l.quantity}</span></p>
                        <p className="price">{formatINR(l.unitPrice * l.quantity)}</p>
                      </div>
                      <p className="mt-1 text-xs text-taupe">{comps.map((c) => c.name).join(" · ")}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <h2 className="text-3xl">Recipients ({order.recipients.length})</h2>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2">
              {order.recipients.map((r) => (
                <li key={r.id} className="card p-6">
                  <p className="font-display text-2xl">{r.name}</p>
                  <p className="mt-2 text-sm leading-relaxed text-taupe">
                    {r.line1}{r.line2 ? `, ${r.line2}` : ""}<br />
                    {r.city}{r.state ? `, ${r.state}` : ""} <span className="price">{r.pincode}</span><br />
                    <span className="price">{r.phone}</span>
                  </p>
                  <p className="mt-3 text-xs uppercase tracking-[0.18em]">
                    Delivers {r.deliveryDate.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}
                  </p>
                  {r.giftMessage && <blockquote className="mt-4 border-l-2 border-gold pl-4 font-display text-lg italic">“{r.giftMessage}”</blockquote>}
                  <p className="price mt-4 text-xs text-taupe">{formatINR(r.subtotal)} + delivery {r.deliveryFee ? formatINR(r.deliveryFee) : "complimentary"}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="card h-fit p-7">
          <p className="eyebrow">Payment</p>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><dt>Hampers per recipient</dt><dd className="price">{formatINR(perRecipientSubtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery per recipient</dt><dd className="price">{order.deliveryFeeEach ? formatINR(order.deliveryFeeEach) : "Complimentary"}</dd></div>
            <div className="flex justify-between"><dt>Recipients</dt><dd className="price">× {order.recipients.length}</dd></div>
            <div className="flex justify-between border-t border-espresso pt-3 text-base"><dt>Total paid</dt><dd className="price font-display text-3xl">{formatINR(order.total)}</dd></div>
          </dl>
          <div className="mt-6 space-y-1 border-t border-sand pt-5 text-xs text-taupe">
            <p>Card ending <span className="price">{order.cardLast4 ?? "----"}</span> (simulated)</p>
            <p className="price break-all">Ref: {order.paymentRef}</p>
            <p className="pt-3">Billed to: {order.billingName}, {order.billingLine1}, {order.billingCity} <span className="price">{order.billingPincode}</span></p>
          </div>
        </aside>
      </div>
    </section>
  );
}
