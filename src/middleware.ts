import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionJwt } from "@/lib/auth/jwt";

const PUBLIC_PATHS = [
  "/login",
  "/forgot-password",
  "/reset-password",
  "/verify",
  "/api/auth/login",
  "/api/auth/demo-login",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/certificates/verify",
  "/api/health",
];

const ADMIN_ROLES = new Set([
  "super_admin",
  "hr_admin",
  "training_admin",
  "department_manager",
  "trainer",
]);

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = token ? await verifySessionJwt(token) : null;

  if (!payload) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    if (!ADMIN_ROLES.has(payload.role)) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { error: "Forbidden: administrator access required" },
          { status: 403 }
        );
      }
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
