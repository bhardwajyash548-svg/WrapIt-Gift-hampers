import { BoxForm } from "@/components/admin/BoxForm";
import { requireAdmin } from "@/lib/guards";

export const metadata = { title: "New box" };

export default async function NewBox() {
  await requireAdmin("/admin/boxes/new");
  return (<div><h1 className="text-5xl">New box type</h1><div className="mt-8"><BoxForm /></div></div>);
}
