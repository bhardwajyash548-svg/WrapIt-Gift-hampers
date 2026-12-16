import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guards";
import { formatINR } from "@/lib/rules";

export const metadata = { title: "Items" };

export default async function AdminItems() {
  await requireAdmin("/admin/items");
  const items = await db.item.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] });
  return (
    <div>
      <div className="flex items-end justify-between"><h1 className="text-5xl">Items <span className="price text-2xl text-taupe">({items.length})</span></h1><Link href="/admin/items/new" className="btn-primary">New item</Link></div>
      <table className="mt-8 w-full text-sm">
        <thead className="text-left text-[11px] uppercase tracking-[0.18em] text-taupe"><tr><th className="py-2" /><th>Name</th><th>Category</th><th>Shape</th><th>Status</th><th className="text-right">Price</th><th /></tr></thead>
        <tbody className="divide-y divide-sand border-y border-sand">
          {items.map((i) => (
            <tr key={i.id}>
              <td className="py-2 pr-3"><div className="relative h-12 w-12 overflow-hidden bg-ivory"><Image src={i.imageUrl} alt="" fill sizes="48px" className="object-cover" /></div></td>
              <td>{i.name}</td><td>{i.category}</td><td className="text-xs">{i.shape}</td>
              <td>{i.isActive ? "Active" : <span className="text-taupe">Hidden</span>}</td>
              <td className="price text-right">{formatINR(i.price)}</td>
              <td className="pl-4 text-right"><Link href={`/admin/items/${i.id}`} className="text-xs uppercase tracking-[0.18em] underline underline-offset-4 hover:text-gold">Edit</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
