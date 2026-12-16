import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guards";
import { formatINR } from "@/lib/rules";

export const metadata = { title: "Boxes" };

export default async function AdminBoxes() {
  await requireAdmin("/admin/boxes");
  const boxes = await db.boxType.findMany({ orderBy: { price: "asc" } });
  return (
    <div>
      <div className="flex items-end justify-between"><h1 className="text-5xl">Box types</h1><Link href="/admin/boxes/new" className="btn-primary">New box</Link></div>
      <ul className="mt-8 grid gap-6 sm:grid-cols-3">
        {boxes.map((b) => (
          <li key={b.id} className="card">
            <div className="relative aspect-[4/3] overflow-hidden"><Image src={b.imageUrl} alt="" fill sizes="30vw" className="object-cover" /></div>
            <div className="p-5">
              <div className="flex items-center gap-2"><span className="h-4 w-4 border border-sand" style={{ background: b.colorHex }} /><span className="h-4 w-4 border border-sand" style={{ background: b.accentHex }} /></div>
              <p className="mt-2 font-display text-2xl">{b.name}</p>
              <p className="text-xs text-taupe">{b.material}</p>
              <div className="mt-3 flex items-center justify-between"><span className="price">{formatINR(b.price)}{b.isActive ? "" : " · hidden"}</span><Link href={`/admin/boxes/${b.id}`} className="text-xs uppercase tracking-[0.18em] underline underline-offset-4 hover:text-gold">Edit</Link></div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
