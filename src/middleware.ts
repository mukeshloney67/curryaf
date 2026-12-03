/**
 * Sends signed-out visitors to sign-in before pages that need an account. Only looks for the
 * session cookie (no database call); the pages and API routes do the real check.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function middleware(req: NextRequest) {
  if (getSessionCookie(req, { cookiePrefix: "curryaf" })) return NextResponse.next();
  const to = new URL("/signup", req.url);
  to.searchParams.set("mode", "login");
  to.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(to);
}

export const config = {
  // Node.js, not Edge: Vercel has deprecated the Edge runtime, and Next flags code inside
  // better-auth/cookies (its JWT library) as unsupported there.
  runtime: "nodejs",
  matcher: [
    "/dashboard/:path*", "/stats/:path*", "/saved/:path*", "/profile/:path*", "/quiz/:path*", "/results/:path*",
    "/exam/:path*", "/mock-tests/:path*", "/weak-spot/:path*", "/checkout/:path*", "/admin/:path*",
  ],
};
