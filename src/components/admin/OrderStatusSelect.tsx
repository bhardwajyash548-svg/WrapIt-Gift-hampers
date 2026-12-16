"use client";

import { useState } from "react";

const STATUSES = ["PENDING_PAYMENT", "PAID", "PREPARING", "DISPATCHED", "DELIVERED", "CANCELLED"];

export function OrderStatusSelect({ id, status }: { id: string; status: string }) {
  const [value, setValue] = useState(status);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  return (
    <div className="flex items-center gap-2">
      <select
        aria-label="Order status"
        value={value}
        onChange={async (e) => {
          const next = e.target.value;
          const prev = value;
          setValue(next);
          setState("saving");
          const res = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) });
          if (res.ok) setState("saved");
          else {
            setValue(prev);
            setState("error");
          }
        }}
        className="border border-sand bg-transparent px-2 py-1 text-xs"
      >
        {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ").toLowerCase()}</option>)}
      </select>
      <span className="w-10 text-[10px] text-taupe" aria-live="polite">{state === "saving" ? "…" : state === "saved" ? "Saved" : state === "error" ? "Error" : ""}</span>
    </div>
  );
}
