import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-32 bg-espresso text-alabaster/80">
      <div className="container-luxe grid gap-12 py-20 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-display text-5xl text-alabaster">Wrap<span className="italic text-gold">It</span></p>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-alabaster/60">
            Bespoke gift hampers, assembled by hand in small batches and tied with care. Every piece is chosen to be kept, savoured or shared.
          </p>
        </div>
        <div>
          <p className="eyebrow !text-alabaster/50">Shop</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/hampers" className="hover:text-gold">All hampers</Link></li>
            <li><Link href="/build" className="hover:text-gold">Build your own</Link></li>
            <li><Link href="/hampers?category=Celebration" className="hover:text-gold">Celebrations</Link></li>
            <li><Link href="/hampers?occasion=Corporate" className="hover:text-gold">Corporate gifting</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow !text-alabaster/50">Care</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/account" className="hover:text-gold">Occasion reminders</Link></li>
            <li><Link href="/orders" className="hover:text-gold">Track an order</Link></li>
            <li className="text-alabaster/50">Payments on this site are simulated — no real charges.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-alabaster/10">
        <div className="container-luxe flex flex-col justify-between gap-2 py-6 text-[11px] uppercase tracking-[0.2em] text-alabaster/40 sm:flex-row">
          <span>© {new Date().getFullYear()} WrapIt Atelier</span>
          <span>Photography via Unsplash</span>
        </div>
      </div>
    </footer>
  );
}
