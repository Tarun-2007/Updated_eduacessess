import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "eduassess-global-jwt-secret-change-me-in-production-please-32"
);
const COOKIE_NAME = "eduassess_token";

async function getUserFromReq(req: NextRequest) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as any;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const user = await getUserFromReq(req);

  // Public paths
  const isPublic =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname.startsWith("/api/auth/login") ||
    pathname.startsWith("/api/auth/register") ||
    pathname.startsWith("/api/auth/logout") ||
    pathname.startsWith("/api/health") ||
    pathname === "/";

  if (isPublic) {
    // If logged in and trying to access login/register, redirect
    if (user && pathname === "/login") {
      const target = user.role === "ADMIN" ? "/admin/dashboard" : "/student/dashboard";
      return NextResponse.redirect(new URL(target, req.url));
    }
    if (user && pathname === "/register" && user.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/student/dashboard", req.url));
    }
    return NextResponse.next();
  }

  // Protected
  if (!user) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (user.status !== "ACTIVE") {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Account is not active" }, { status: 403 });
    }
    const res = NextResponse.redirect(new URL("/login", req.url));
    res.cookies.delete(COOKIE_NAME);
    return res;
  }

  // Admin-only paths
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    if (user.role !== "ADMIN") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/student/dashboard", req.url));
    }
  }

  // Student-only paths
  if (pathname.startsWith("/student") || pathname.startsWith("/api/student")) {
    if (user.role !== "STUDENT") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/admin/dashboard", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/student/:path*",
    "/api/admin/:path*",
    "/api/student/:path*",
    "/api/auth/me",
    "/api/auth/profile",
    "/api/auth/change-password",
    "/login",
    "/register",
  ],
};
