"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useCart } from "./cart/CartContext";

type U = { name: string; role: "USER" | "ADMIN" } | null;

const NAV = [
  { href: "/hampers", label: "Hampers" },
  { href: "/build", label: "Build your own" },
  { href: "/hampers?occasion=Birthday", label: "Birthdays" },
  { href: "/hampers?category=Wellness", label: "Wellness" },
];

export function HeaderClient({ user }: { user: U }) {
  const { cart, setOpen } = useCart();
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  return (
    <header className={`sticky top-0 z-30 transition-colors duration-500 ${scrolled ? "bg-alabaster/90 backdrop-blur-md border-b border-sand/70" : "bg-alabaster/0 border-b border-transparent"}`}>
      <div className="bg-espresso text-alabaster/90 text-center text-[11px] tracking-[0.22em] uppercase py-2">
        Complimentary delivery above ₹2,500 · Send one order to up to five addresses
      </div>
      <div className="container-luxe flex h-[72px] items-center justify-between gap-6">
        <button className="md:hidden text-xs uppercase tracking-[0.2em]" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="mobile-nav">
          {menu ? "Close" : "Menu"}
        </button>
        <nav className="hidden md:flex items-center gap-8 text-[12px] uppercase tracking-[0.2em]" aria-label="Primary">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`relative py-1 hover:text-gold transition-colors ${pathname === n.href ? "text-gold" : ""}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/" className="absolute left-1/2 -translate-x-1/2 font-display text-[30px] tracking-[0.04em] leading-none" aria-label="WrapIt home">
          Wrap<span className="italic text-gold">It</span>
        </Link>
        <div className="flex items-center gap-5 text-[12px] uppercase tracking-[0.2em]">
          {user ? (
            <>
              {user.role === "ADMIN" && <Link href="/admin" className="hidden sm:inline hover:text-gold">Admin</Link>}
              <Link href="/orders" className="hidden sm:inline hover:text-gold">Orders</Link>
              <Link href="/account" className="hidden sm:inline hover:text-gold">Account</Link>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="hidden lg:inline text-taupe hover:text-espresso">Sign out</button>
            </>
          ) : (
            <Link href="/login" className="hover:text-gold">Sign in</Link>
          )}
          <button onClick={() => setOpen(true)} className="relative flex items-center gap-2 hover:text-gold" aria-label={`Open bag, ${cart?.count ?? 0} items`}>
            Bag
            <motion.span
              key={cart?.count ?? 0}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="price inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-espresso px-1.5 text-[10px] text-alabaster"
            >
              {cart?.count ?? 0}
            </motion.span>
          </button>
        </div>
      </div>
      <AnimatePresence>
        {menu && (
          <motion.nav
            id="mobile-nav"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden overflow-hidden border-t border-sand bg-alabaster"
            aria-label="Mobile"
          >
            <div className="container-luxe flex flex-col gap-4 py-6 font-display text-2xl">
              {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setMenu(false)}>{n.label}</Link>)}
              {user && <Link href="/orders" onClick={() => setMenu(false)}>Orders</Link>}
              {user && <Link href="/account" onClick={() => setMenu(false)}>Account</Link>}
              {user?.role === "ADMIN" && <Link href="/admin" onClick={() => setMenu(false)}>Admin</Link>}
              {user && <button className="text-left text-taupe" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
