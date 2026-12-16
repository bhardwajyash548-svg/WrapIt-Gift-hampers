import { notFound } from "next/navigation";
import { BoxForm } from "@/components/admin/BoxForm";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guards";

export const metadata = { title: "Edit box" };

export default async function EditBox({ params }: PageProps<"/admin/boxes/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/boxes/${id}`);
  const b = await db.boxType.findUnique({ where: { id } });
  if (!b) notFound();
  return (
    <div><h1 className="text-5xl">Edit box type</h1><div className="mt-8">
      <BoxForm initial={{ id: b.id, slug: b.slug, name: b.name, description: b.description, material: b.material, price: b.price, imageUrl: b.imageUrl, colorHex: b.colorHex, accentHex: b.accentHex, isActive: b.isActive }} />
    </div></div>
  );
}
