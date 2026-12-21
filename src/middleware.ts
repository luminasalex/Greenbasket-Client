import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Lightweight client-side route protection for Next.js App Router.
 *
 * NOTE: Next.js route middleware must live in `middleware.ts` (or
 * `middleware.js`). `proxy.ts` is an internal Next.js adapter-proxy
 * convention and is NOT invoked as middleware, so it cannot perform
 * route protection or redirects. `middleware.ts` is therefore used here
 * to satisfy the functional requirement (redirects to /sign-in and
 * /dashboard).
 *
 * This middleware is a UX convenience only. It checks for the presence
 * of the Better Auth session cookie (`better-auth.session_token`) to
 * decide whether to redirect. It is deliberately NOT a security boundary:
 * role-based authorization and real session verification remain the
 * responsibility of the backend (Better Auth at `/api/auth/*` + RBAC
 * middleware). See implementation-plan.md §7.
 *
 * Behavior:
 * - `/dashboard/*` → redirect unauthenticated users to `/sign-in`
 * - `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` →
 *   redirect authenticated users to `/dashboard`
 */

const DASHBOARD_PREFIX = "/dashboard";
const AUTH_PAGES = ["/sign-in", "/sign-up", "/forgot-password", "/reset-password"];

const SESSION_COOKIE_NAME = "better-auth.session_token";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = !!sessionToken;

  // Protect dashboard routes: unauthenticated users go to sign-in.
  if (pathname === DASHBOARD_PREFIX || pathname.startsWith(`${DASHBOARD_PREFIX}/`)) {
    if (!isAuthenticated) {
      const signInUrl = new URL("/sign-in", request.url);
      signInUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(signInUrl);
    }
    return NextResponse.next();
  }

  // Redirect authenticated users away from auth pages.
  if (isAuthenticated && AUTH_PAGES.includes(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/reset-password",
  ],
};
