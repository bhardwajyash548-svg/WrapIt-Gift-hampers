import type { Metadata } from "next";
import { Studio } from "@/components/studio/Studio";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Build your own hamper", description: "Compose a bespoke hamper in our 3D studio." };

export default async function BuildPage() {
  const [boxes, items] = await Promise.all([
    db.boxType.findMany({
      where: { isActive: true },
      orderBy: { price: "asc" },
      select: { id: true, slug: true, name: true, material: true, description: true, price: true, imageUrl: true, colorHex: true, accentHex: true },
    }),
    db.item.findMany({
      where: { isActive: true },
      orderBy: [{ category: "asc" }, { price: "asc" }],
      select: { id: true, name: true, category: true, price: true, imageUrl: true, description: true, shape: true, accentHex: true },
    }),
  ]);

  return (
    <section className="container-luxe pt-10">
      <p className="eyebrow">The studio</p>
      <h1 className="mt-3 text-5xl sm:text-6xl">Build your own hamper</h1>
      <p className="mt-3 max-w-xl text-taupe">Choose one box, then three to six pieces. Your price is the box plus every piece you select.</p>
      {boxes.length === 0 || items.length < 3 ? (
        <p className="mt-16 text-taupe">The studio is being restocked. Please check back shortly.</p>
      ) : (
        <Studio boxes={boxes} items={items} />
      )}
    </section>
  );
}
