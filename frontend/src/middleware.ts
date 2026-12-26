import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const token = request.cookies.get("travelapp_token")?.value;

  const { pathname, search } = request.nextUrl;

  const isAdminRoute = pathname.startsWith("/admin");
  const isProtected =
    isAdminRoute ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/checkout");

  if (isProtected && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (isAdminRoute) {
    const rawUser = request.cookies.get("travelapp_user")?.value;
    if (rawUser) {
      try {
        const parsed = JSON.parse(rawUser) as { role?: string };
        if (parsed.role !== "Admin") {
          return NextResponse.redirect(new URL("/dashboard", request.url));
        }
      } catch {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/checkout/:path*", "/admin/:path*"],
};
