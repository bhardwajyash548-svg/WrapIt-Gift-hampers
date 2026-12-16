import { notFound } from "next/navigation";
import { HamperForm } from "@/components/admin/HamperForm";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guards";

export const metadata = { title: "Edit hamper" };

export default async function EditHamper({ params }: PageProps<"/admin/hampers/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/hampers/${id}`);
  const [h, items] = await Promise.all([
    db.hamper.findUnique({ where: { id }, include: { items: { select: { itemId: true } } } }),
    db.item.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }], select: { id: true, name: true, category: true, price: true } }),
  ]);
  if (!h) notFound();
  return (
    <div>
      <h1 className="text-5xl">Edit hamper</h1>
      <div className="mt-8">
        <HamperForm
          items={items}
          initial={{ id: h.id, slug: h.slug, name: h.name, tagline: h.tagline, description: h.description, price: h.price, imageUrl: h.imageUrl, category: h.category, occasions: h.occasions, featured: h.featured, isActive: h.isActive, itemIds: h.items.map((i) => i.itemId) }}
        />
      </div>
    </div>
  );
}
