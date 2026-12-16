import Link from "next/link";
import { requireAdmin } from "@/lib/guards";

export const metadata = { title: { default: "Admin", template: "%s · Admin · WrapIt" } };

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/hampers", label: "Hampers" },
  { href: "/admin/items", label: "Items" },
  { href: "/admin/boxes", label: "Boxes" },
  { href: "/admin/orders", label: "Orders" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Guarded here AND in every admin page/route (layouts alone aren't a security boundary).
  await requireAdmin("/admin");
  return (
    <div className="container-luxe grid gap-10 pt-10 lg:grid-cols-[200px_1fr]">
      <aside>
        <p className="eyebrow">Atelier admin</p>
        <nav className="mt-4 flex gap-4 overflow-x-auto text-sm lg:flex-col lg:gap-2" aria-label="Admin">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="shrink-0 py-1 hover:text-gold">{n.label}</Link>)}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
