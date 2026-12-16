import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { formatINR } from "@/lib/rules";
import { Reminders } from "./Reminders";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const [reminders, orderStats] = await Promise.all([
    db.reminder.findMany({ where: { userId: user.id }, orderBy: { date: "asc" } }),
    db.order.aggregate({ where: { userId: user.id }, _count: { _all: true }, _sum: { total: true } }),
  ]);

  return (
    <section className="container-luxe pt-14">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-sand pb-10">
        <div>
          <p className="eyebrow">Your account</p>
          <h1 className="mt-3 text-6xl">Hello, {user.name.split(" ")[0]}</h1>
          <p className="mt-2 text-taupe">{user.email}{user.role === "ADMIN" ? " · Administrator" : ""}</p>
        </div>
        <div className="flex gap-10">
          <div><p className="price font-display text-4xl">{orderStats._count._all}</p><p className="eyebrow">Orders</p></div>
          <div><p className="price font-display text-4xl">{formatINR(orderStats._sum.total ?? 0)}</p><p className="eyebrow">Gifted</p></div>
          <Link href="/orders" className="btn-ghost self-center">Order history</Link>
        </div>
      </div>
      <div className="mt-14">
        <p className="eyebrow">Occasion reminders</p>
        <div className="mt-6">
          <Reminders
            initial={reminders.map((r) => ({ id: r.id, title: r.title, occasion: r.occasion, date: r.date.toISOString().slice(0, 10), recurring: r.recurring, notes: r.notes }))}
          />
        </div>
      </div>
    </section>
  );
}
