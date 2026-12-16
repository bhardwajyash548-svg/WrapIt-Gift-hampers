import "server-only";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { notFound, redirect } from "next/navigation";
import { authOptions } from "./auth";
import { db } from "./db";

export type SessionUser = { id: string; name: string; email: string; role: "USER" | "ADMIN" };

/**
 * Resolves the signed-in user from the session cookie and re-reads them from the DB,
 * so a deleted user or a changed role takes effect immediately (the DB is the source of truth).
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id;
  if (!id) return null;
  return db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true } });
}

/** Page guard: redirects logged-out visitors to /login with a return path. */
export async function requireUser(returnTo: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(returnTo)}`);
  return user;
}

/** Page guard for /admin: logged-out → /login, non-admin → 404 (does not reveal the admin area). */
export async function requireAdmin(returnTo = "/admin"): Promise<SessionUser> {
  const user = await requireUser(returnTo);
  if (user.role !== "ADMIN") notFound();
  return user;
}

type ApiResult = { user: SessionUser; error?: never } | { user?: never; error: NextResponse };

export async function apiUser(): Promise<ApiResult> {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: "Please sign in." }, { status: 401 }) };
  return { user };
}

export async function apiAdmin(): Promise<ApiResult> {
  const res = await apiUser();
  if (res.error) return res;
  if (res.user.role !== "ADMIN") return { error: NextResponse.json({ error: "Admins only." }, { status: 403 }) };
  return res;
}
