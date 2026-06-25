import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/lib/auth";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthRoute = pathname === "/login";
  const isLoginApi = pathname === "/api/auth/login" || pathname === "/api/auth/logout";
  const isPublicAsset = pathname.startsWith("/_next") || pathname.startsWith("/favicon") || pathname.startsWith("/uploads");
  const authCookie = request.cookies.get(AUTH_COOKIE)?.value;

  if (isAuthRoute && authCookie === "1") {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  if (isAuthRoute || isLoginApi || isPublicAsset) {
    return NextResponse.next();
  }

  if (authCookie === "1") {
    return NextResponse.next();
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!api/health).*)"]
};
