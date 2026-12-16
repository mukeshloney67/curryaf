/**
 * Sends signed-out visitors to log in before pages that need an account. Only looks for the
 * session cookie (no database call); the pages and API routes do the real check.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function middleware(req: NextRequest) {
  if (getSessionCookie(req, { cookiePrefix: "curryaf" })) return NextResponse.next();
  const to = new URL("/login", req.url);
  to.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(to);
}

export const config = {
  // Node.js, not Edge: Vercel has deprecated the Edge runtime, and Next flags code inside
  // better-auth/cookies (its JWT library) as unsupported there.
  runtime: "nodejs",
  matcher: [
    "/home/:path*", "/onboarding/:path*", "/australian/:path*", "/british/:path*", "/american/:path*",
    "/lesson/:path*", "/play/:path*", "/practice/:path*", "/challenges/:path*", "/revision/:path*",
    "/progress/:path*", "/achievements/:path*", "/leaderboard/:path*", "/words/:path*", "/me/:path*",
    "/settings/:path*", "/subscription/:path*", "/notifications/:path*", "/admin/:path*",
  ],
};
