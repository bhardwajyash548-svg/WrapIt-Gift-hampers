"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { formatINR } from "@/lib/rules";
import { CartLines } from "./CartLines";
import { useCart } from "./CartContext";

export function CartDrawer() {
  const { cart, open, setOpen, signedIn } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-espresso/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
            className="fixed right-0 top-0 z-50 flex h-dvh w-full max-w-[440px] flex-col bg-alabaster shadow-[-20px_0_60px_-30px_rgba(30,25,22,0.35)]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.55 }}
          >
            <header className="flex items-center justify-between border-b border-sand px-7 py-6">
              <div>
                <p className="eyebrow">Your bag</p>
                <h2 className="text-3xl">{cart?.count ? `${cart.count} ${cart.count === 1 ? "piece" : "pieces"}` : "Empty, for now"}</h2>
              </div>
              <button ref={closeRef} onClick={() => setOpen(false)} className="p-2 text-sm uppercase tracking-[0.2em] text-taupe hover:text-espresso" aria-label="Close bag">
                Close
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-7 py-6">
              {!signedIn ? (
                <EmptyState message="Sign in to keep a bag that follows you across devices." cta={{ href: "/login", label: "Sign in" }} />
              ) : !cart || cart.lines.length === 0 ? (
                <EmptyState message="Nothing here yet. Begin with a curated hamper, or compose your own." cta={{ href: "/hampers", label: "Browse hampers" }} />
              ) : (
                <CartLines compact />
              )}
            </div>

            {signedIn && cart && cart.lines.length > 0 && (
              <footer className="border-t border-sand px-7 py-6">
                <div className="flex items-baseline justify-between">
                  <span className="eyebrow">Subtotal</span>
                  <span className="price text-2xl font-display">{formatINR(cart.subtotal)}</span>
                </div>
                <p className="mt-1 text-xs text-taupe">Delivery and recipients are set at checkout.</p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <Link href="/cart" onClick={() => setOpen(false)} className="btn-ghost">View bag</Link>
                  <Link href="/checkout" onClick={() => setOpen(false)} className="btn-primary">Checkout</Link>
                </div>
              </footer>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function EmptyState({ message, cta }: { message: string; cta: { href: string; label: string } }) {
  const { setOpen } = useCart();
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="relative mb-8 h-40 w-40 overflow-hidden rounded-full">
        <Image src="https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=400&q=75" alt="A kraft gift box tied with ribbon" fill sizes="160px" className="object-cover" />
      </div>
      <p className="max-w-[260px] text-taupe">{message}</p>
      <Link href={cta.href} onClick={() => setOpen(false)} className="btn-primary mt-6">{cta.label}</Link>
    </div>
  );
}
