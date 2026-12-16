"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function useAdminSubmit(url: string, method: "POST" | "PUT", redirectTo: string) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(body: unknown) {
    setPending(true);
    setMessage(null);
    setErrors({});
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json().catch(() => ({}))) as { error?: string; fieldErrors?: Record<string, string> };
      if (!res.ok) {
        setErrors(data.fieldErrors ?? {});
        setMessage(data.error ?? "Couldn't save.");
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } finally {
      setPending(false);
    }
  }
  return { submit, errors, message, pending };
}
