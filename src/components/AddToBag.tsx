"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart, type CartView } from "./cart/CartContext";

type Body = { kind: "READY"; hamperId: string; quantity?: number } | { kind: "CUSTOM"; boxTypeId: string; itemIds: string[]; name?: string; quantity?: number };

export function useAddToBag() {
  const { signedIn, setCart, setOpen } = useCart();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add(body: Body, returnTo: string): Promise<boolean> {
    if (!signedIn) {
      router.push(`/login?callbackUrl=${encodeURIComponent(returnTo)}`);
      return false;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json()) as CartView & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Couldn't add this to your bag.");
        return false;
      }
      setCart(data);
      setOpen(true);
      return true;
    } catch {
      setError("Network error — please try again.");
      return false;
    } finally {
      setPending(false);
    }
  }
  return { add, pending, error };
}

export function AddHamperButton({ hamperId, slug }: { hamperId: string; slug: string }) {
  const { add, pending, error } = useAddToBag();
  return (
    <div>
      <button className="btn-primary w-full sm:w-auto sm:min-w-[260px]" disabled={pending} onClick={() => add({ kind: "READY", hamperId }, `/hampers/${slug}`)}>
        {pending ? "Adding…" : "Add to bag"}
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </div>
  );
}
