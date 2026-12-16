const LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PREPARING: "Being wrapped",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export function OrderStatus({ status }: { status: string }) {
  const tone = status === "CANCELLED" ? "border-danger text-danger" : status === "DELIVERED" ? "border-espresso text-espresso" : "border-gold text-gold";
  return <span className={`inline-block border px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] ${tone}`}>{LABELS[status] ?? status}</span>;
}
