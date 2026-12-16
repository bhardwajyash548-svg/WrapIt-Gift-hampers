import { notFound } from "next/navigation";
import { ItemForm } from "@/components/admin/ItemForm";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guards";

export const metadata = { title: "Edit item" };

export default async function EditItem({ params }: PageProps<"/admin/items/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/items/${id}`);
  const i = await db.item.findUnique({ where: { id } });
  if (!i) notFound();
  return (
    <div><h1 className="text-5xl">Edit item</h1><div className="mt-8">
      <ItemForm initial={{ id: i.id, slug: i.slug, name: i.name, description: i.description, category: i.category, price: i.price, imageUrl: i.imageUrl, shape: i.shape, accentHex: i.accentHex, isActive: i.isActive }} />
    </div></div>
  );
}
