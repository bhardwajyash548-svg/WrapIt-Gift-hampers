import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guards";
import { formatINR } from "@/lib/rules";

export const metadata = { title: "Hampers" };

export default async function AdminHampers() {
  await requireAdmin("/admin/hampers");
  const hampers = await db.hamper.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { items: true } } } });
  return (
    <div>
      <div className="flex items-end justify-between"><h1 className="text-5xl">Hampers</h1><Link href="/admin/hampers/new" className="btn-primary">New hamper</Link></div>
      <table className="mt-8 w-full text-sm">
        <thead className="text-left text-[11px] uppercase tracking-[0.18em] text-taupe"><tr><th className="py-2" /><th>Name</th><th>Category</th><th>Items</th><th>Status</th><th className="text-right">Price</th><th /></tr></thead>
        <tbody className="divide-y divide-sand border-y border-sand">
          {hampers.map((h) => (
            <tr key={h.id}>
              <td className="py-2 pr-3"><div className="relative h-14 w-12 overflow-hidden bg-ivory"><Image src={h.imageUrl} alt="" fill sizes="48px" className="object-cover" /></div></td>
              <td><p className="font-display text-lg">{h.name}</p><p className="text-xs text-taupe">/{h.slug}</p></td>
              <td>{h.category}</td>
              <td className="price">{h._count.items}</td>
              <td>{h.isActive ? "Live" : <span className="text-taupe">Hidden</span>}{h.featured ? " · Featured" : ""}</td>
              <td className="price text-right">{formatINR(h.price)}</td>
              <td className="pl-4 text-right"><Link href={`/admin/hampers/${h.id}`} className="text-xs uppercase tracking-[0.18em] underline underline-offset-4 hover:text-gold">Edit</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
