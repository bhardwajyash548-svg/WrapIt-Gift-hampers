import { ItemForm } from "@/components/admin/ItemForm";
import { requireAdmin } from "@/lib/guards";

export const metadata = { title: "New item" };

export default async function NewItem() {
  await requireAdmin("/admin/items/new");
  return (<div><h1 className="text-5xl">New item</h1><div className="mt-8"><ItemForm /></div></div>);
}
