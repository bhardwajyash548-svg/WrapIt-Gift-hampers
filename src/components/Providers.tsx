"use client";

import { MotionConfig } from "framer-motion";
import { SessionProvider } from "next-auth/react";
import { CartProvider } from "./cart/CartContext";

export function Providers({ children, signedIn }: { children: React.ReactNode; signedIn: boolean }) {
  return (
    <SessionProvider>
      {/* reducedMotion="user" makes every motion component honour prefers-reduced-motion */}
      <MotionConfig reducedMotion="user" transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.6 }}>
        <CartProvider signedIn={signedIn}>{children}</CartProvider>
      </MotionConfig>
    </SessionProvider>
  );
}
