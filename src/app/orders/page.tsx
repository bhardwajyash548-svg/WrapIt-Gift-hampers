import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { OrderStatus } from "@/components/OrderStatus";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { formatINR } from "@/lib/rules";

export const metadata: Metadata = { title: "Your orders" };

export default async function OrdersPage() {
  const user = await requireUser("/orders");
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { lines: { select: { name: true, imageUrl: true }, take: 3 }, _count: { select: { recipients: true, lines: true } } },
  });

  return (
    <section className="container-luxe pt-14">
      <p className="eyebrow">Order history</p>
      <h1 className="mt-3 text-6xl">Your orders</h1>
      {orders.length === 0 ? (
        <div className="mt-12 border border-dashed border-sand py-24 text-center">
          <p className="font-display text-4xl">No orders yet</p>
          <Link href="/hampers" className="btn-primary mt-8">Find a hamper</Link>
        </div>
      ) : (
        <ul className="mt-12 divide-y divide-sand border-y border-sand">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="group grid items-center gap-6 py-7 sm:grid-cols-[auto_1fr_auto]">
                <div className="flex -space-x-6">
                  {o.lines.map((l, i) => (
                    <div key={i} className="relative h-20 w-16 overflow-hidden border-2 border-alabaster bg-ivory">
                      <Image src={l.imageUrl} alt="" fill sizes="64px" className="object-cover" />
                    </div>
                  ))}
                </div>
                <div>
                  <p className="price font-display text-2xl group-hover:text-gold">{o.number}</p>
                  <p className="text-sm text-taupe">
                    {o.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} · {o._count.lines} item line{o._count.lines === 1 ? "" : "s"} · {o._count.recipients} recipient{o._count.recipients === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-6">
                  <OrderStatus status={o.status} />
                  <span className="price text-lg">{formatINR(o.total)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
