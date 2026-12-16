import { HamperForm } from "@/components/admin/HamperForm";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guards";

export const metadata = { title: "New hamper" };

export default async function NewHamper() {
  await requireAdmin("/admin/hampers/new");
  const items = await db.item.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }], select: { id: true, name: true, category: true, price: true } });
  return (<div><h1 className="text-5xl">New hamper</h1><div className="mt-8"><HamperForm items={items} /></div></div>);
}
