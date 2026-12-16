import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { getSessionUser } from "@/lib/guards";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const callbackUrl = typeof sp.callbackUrl === "string" ? sp.callbackUrl : null;
  if (await getSessionUser()) redirect(callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/");
  return (
    <AuthShell eyebrow="Welcome back" title="Sign in" image="https://images.unsplash.com/photo-1608755728617-aefab37d2edd?auto=format&fit=crop&w=1400&q=80">
      {callbackUrl && <p className="mb-8 border-l-2 border-gold pl-4 text-sm text-taupe">Please sign in to continue.</p>}
      <LoginForm callbackUrl={callbackUrl} />
    </AuthShell>
  );
}
