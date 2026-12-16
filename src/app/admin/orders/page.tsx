import { OrderStatusSelect } from "@/components/admin/OrderStatusSelect";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guards";
import { formatINR } from "@/lib/rules";

export const metadata = { title: "All orders" };

export default async function AdminOrders() {
  await requireAdmin("/admin/orders");
  const orders = await db.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { name: true, email: true } }, lines: { select: { name: true, quantity: true } }, recipients: { select: { name: true, city: true, deliveryDate: true } } },
  });
  return (
    <div>
      <h1 className="text-5xl">All orders <span className="price text-2xl text-taupe">({orders.length})</span></h1>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="text-left text-[11px] uppercase tracking-[0.18em] text-taupe"><tr><th className="py-2">Order</th><th>Customer</th><th>Contents</th><th>Recipients</th><th>Status</th><th className="text-right">Total</th></tr></thead>
          <tbody className="divide-y divide-sand border-y border-sand align-top">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="py-3"><p className="price">{o.number}</p><p className="text-xs text-taupe">{o.createdAt.toLocaleDateString("en-IN")}</p></td>
                <td className="py-3"><p>{o.user.name}</p><p className="text-xs text-taupe">{o.user.email}</p></td>
                <td className="py-3 text-xs">{o.lines.map((l) => `${l.name} ×${l.quantity}`).join(", ")}</td>
                <td className="py-3 text-xs">{o.recipients.map((r) => `${r.name} (${r.city}, ${r.deliveryDate.toISOString().slice(0, 10)})`).join("; ")}</td>
                <td className="py-3"><OrderStatusSelect id={o.id} status={o.status} /></td>
                <td className="price py-3 text-right">{formatINR(o.total)}</td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td className="py-6 text-taupe" colSpan={6}>No orders yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
