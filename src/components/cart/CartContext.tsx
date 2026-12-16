"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartLine = {
  id: string;
  kind: "READY" | "CUSTOM";
  name: string;
  href: string | null;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  components: Array<{ name: string; price: number }>;
  available: boolean;
};
export type CartView = { lines: CartLine[]; subtotal: number; count: number };

type Ctx = {
  cart: CartView | null;
  open: boolean;
  setOpen: (v: boolean) => void;
  refresh: () => Promise<void>;
  setCart: (c: CartView) => void;
  signedIn: boolean;
};

const CartContext = createContext<Ctx | null>(null);

export function CartProvider({ children, signedIn }: { children: React.ReactNode; signedIn: boolean }) {
  const [cart, setCart] = useState<CartView | null>(null);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(async () => {
    if (!signedIn) return setCart(null);
    const res = await fetch("/api/cart", { cache: "no-store" });
    if (res.ok) setCart((await res.json()) as CartView);
  }, [signedIn]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(() => ({ cart, open, setOpen, refresh, setCart, signedIn }), [cart, open, refresh, signedIn]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
