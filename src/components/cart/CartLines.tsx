"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatINR } from "@/lib/rules";
import { useCart, type CartView } from "./CartContext";

export function CartLines({ compact = false }: { compact?: boolean }) {
  const { cart, setCart } = useCart();
  const [busy, setBusy] = useState<string | null>(null);
  if (!cart) return null;

  async function mutate(id: string, init: RequestInit, url = "/api/cart") {
    setBusy(id);
    try {
      const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
      if (res.ok) setCart((await res.json()) as CartView);
    } finally {
      setBusy(null);
    }
  }

  return (
    <ul className="divide-y divide-sand">
      {cart.lines.map((line) => (
        <li key={line.id} className={`flex gap-5 py-5 first:pt-0 ${busy === line.id ? "opacity-50" : ""}`}>
          <div className={`relative shrink-0 overflow-hidden bg-ivory ${compact ? "h-24 w-20" : "h-32 w-28"}`}>
            {line.imageUrl && <Image src={line.imageUrl} alt="" fill sizes="112px" className="object-cover" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow !text-[10px]">{line.kind === "CUSTOM" ? "Built by you" : "Curated hamper"}</p>
                {line.href ? (
                  <Link href={line.href} className="font-display text-xl leading-tight hover:text-gold">{line.name}</Link>
                ) : (
                  <p className="font-display text-xl leading-tight">{line.name}</p>
                )}
              </div>
              <p className="price whitespace-nowrap text-[15px]">{formatINR(line.lineTotal)}</p>
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-taupe">{line.components.map((c) => c.name).join(" · ")}</p>
            {!line.available && <p className="mt-1 text-xs text-danger">No longer available — please remove.</p>}
            <div className="mt-3 flex items-center gap-4 text-sm">
              <div className="flex items-center border border-sand">
                <button
                  aria-label={`Decrease quantity of ${line.name}`}
                  className="px-3 py-1 disabled:opacity-30"
                  disabled={line.quantity <= 1 || !!busy}
                  onClick={() => mutate(line.id, { method: "PATCH", body: JSON.stringify({ cartItemId: line.id, quantity: line.quantity - 1 }) })}
                >−</button>
                <span className="price w-6 text-center" aria-live="polite">{line.quantity}</span>
                <button
                  aria-label={`Increase quantity of ${line.name}`}
                  className="px-3 py-1 disabled:opacity-30"
                  disabled={line.quantity >= 10 || !!busy}
                  onClick={() => mutate(line.id, { method: "PATCH", body: JSON.stringify({ cartItemId: line.id, quantity: line.quantity + 1 }) })}
                >+</button>
              </div>
              <button
                className="text-xs uppercase tracking-[0.18em] text-taupe underline-offset-4 hover:text-espresso hover:underline"
                disabled={!!busy}
                onClick={() => mutate(line.id, { method: "DELETE" }, `/api/cart?id=${encodeURIComponent(line.id)}`)}
              >Remove</button>
              <span className="price ml-auto text-xs text-taupe">{formatINR(line.unitPrice)} each</span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
