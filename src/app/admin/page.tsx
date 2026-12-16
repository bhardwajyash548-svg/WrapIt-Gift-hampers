import Link from "next/link";
import { OrderStatus } from "@/components/OrderStatus";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guards";
import { formatINR } from "@/lib/rules";

export default async function AdminHome() {
  await requireAdmin();
  const [hampers, items, boxes, orders, revenue, users, recent] = await Promise.all([
    db.hamper.count(), db.item.count(), db.boxType.count(), db.order.count(),
    db.order.aggregate({ _sum: { total: true }, where: { status: { not: "CANCELLED" } } }),
    db.user.count(),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { user: { select: { email: true } }, _count: { select: { recipients: true } } } }),
  ]);
  const stats = [
    { label: "Revenue (simulated)", value: formatINR(revenue._sum.total ?? 0) },
    { label: "Orders", value: orders }, { label: "Customers", value: users },
    { label: "Hampers", value: hampers }, { label: "Items", value: items }, { label: "Box types", value: boxes },
  ];
  return (
    <div>
      <h1 className="text-5xl">Overview</h1>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="card p-6"><p className="eyebrow">{s.label}</p><p className="price mt-2 font-display text-4xl">{s.value}</p></div>
        ))}
      </div>
      <div className="mt-12 flex items-end justify-between">
        <h2 className="text-3xl">Recent orders</h2>
        <Link href="/admin/orders" className="text-xs uppercase tracking-[0.2em] underline underline-offset-4">All orders</Link>
      </div>
      <table className="mt-4 w-full text-sm">
        <tbody className="divide-y divide-sand border-y border-sand">
          {recent.map((o) => (
            <tr key={o.id}>
              <td className="price py-3">{o.number}</td>
              <td className="py-3 text-taupe">{o.user.email}</td>
              <td className="py-3">{o._count.recipients} recip.</td>
              <td className="py-3"><OrderStatus status={o.status} /></td>
              <td className="price py-3 text-right">{formatINR(o.total)}</td>
            </tr>
          ))}
          {recent.length === 0 && <tr><td className="py-6 text-taupe">No orders yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
