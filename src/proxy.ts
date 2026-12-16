import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

// First line of defence (UX + cheap rejection). Every page/route ALSO re-checks on the server.
const USER_PAGES = ["/cart", "/checkout", "/orders", "/account"];
const USER_APIS = ["/api/cart", "/api/checkout", "/api/orders", "/api/account", "/api/reviews", "/api/ai/gift-message"];

function matches(path: string, prefixes: string[]) {
  return prefixes.some((p) => path === p || path.startsWith(`${p}/`));
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const isAdminArea = matches(pathname, ["/admin"]);
  const isAdminApi = matches(pathname, ["/api/admin"]);
  const isApi = pathname.startsWith("/api/");

  if (!token && (isAdminArea || isAdminApi || matches(pathname, USER_PAGES) || matches(pathname, USER_APIS))) {
    if (isApi) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const url = new URL("/login", req.url);
    url.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(url);
  }

  if ((isAdminArea || isAdminApi) && token?.role !== "ADMIN") {
    if (isApi) return NextResponse.json({ error: "Admins only." }, { status: 403 });
    return NextResponse.rewrite(new URL("/forbidden", req.url), { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/cart/:path*", "/checkout/:path*", "/orders/:path*", "/account/:path*", "/admin/:path*",
    "/api/admin/:path*", "/api/cart/:path*", "/api/checkout/:path*", "/api/orders/:path*",
    "/api/account/:path*", "/api/reviews/:path*", "/api/ai/gift-message",
  ],
};
