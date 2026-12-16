"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { registerSchema } from "@/lib/validation";

export function RegisterForm({ callbackUrl }: { callbackUrl: string }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = registerSchema.safeParse(data);
    if (!parsed.success) {
      const fe: Record<string, string> = {};
      for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
      return setErrors(fe);
    }
    setPending(true);
    setErrors({});
    const res = await fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string; fieldErrors?: Record<string, string> };
      setPending(false);
      return setErrors(body.fieldErrors ?? { _: body.error ?? "Something went wrong." });
    }
    await signIn("credentials", { email: parsed.data.email, password: parsed.data.password, redirect: false });
    window.location.assign(callbackUrl);
  }

  const field = (name: string, label: string, type = "text", autoComplete?: string) => (
    <div>
      <label htmlFor={name} className="label-luxe">{label}</label>
      <input id={name} name={name} type={type} autoComplete={autoComplete} className="field" aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-err` : undefined} />
      {errors[name] && <p id={`${name}-err`} className="mt-1 text-xs text-danger">{errors[name]}</p>}
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-7" noValidate>
      {field("name", "Full name", "text", "name")}
      {field("email", "Email", "email", "email")}
      {field("password", "Password (8+ characters, a letter and a number)", "password", "new-password")}
      {errors._ && <p role="alert" className="text-sm text-danger">{errors._}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full">{pending ? "Creating account…" : "Create account"}</button>
    </form>
  );
}
