/**
 * Shared plumbing for API route handlers: who is asking, input checks, and error replies.
 */
import { eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { auth } from "./auth";
import { db } from "./db";
import { learners, rateLimit, user as users } from "./db/schema";

export class HttpError extends Error {
  constructor(public status: number, message: string, public code = "request_error") {
    super(message);
  }
}

export const fail = (status: number, message: string, code?: string): never => {
  throw new HttpError(status, message, code);
};

/* ── Who is asking ────────────────────────────────────────────────── */

const listed = (name: string) =>
  (process.env[name] ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

type SessionUser = { id: string; email: string; emailVerified: boolean; name: string; role?: string | null; phoneNumber?: string | null; phoneNumberVerified?: boolean | null };

/** Admins are marked in the database, or listed by verified email or phone in ADMIN_EMAILS / ADMIN_PHONES. */
export function isAdminUser(u: SessionUser) {
  if (u.role === "admin") return true;
  if (u.emailVerified && listed("ADMIN_EMAILS").includes(u.email.toLowerCase())) return true;
  if (u.phoneNumber && u.phoneNumberVerified && listed("ADMIN_PHONES").includes(u.phoneNumber)) return true;
  return false;
}

export async function getViewer() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  // The session cookie keeps a copy of the user for a few minutes. Read the row itself, so a new
  // name, phone number or admin role shows at once, and a deleted account stops working at once.
  const [row] = await db.select({ user: users, learner: learners }).from(users)
    .leftJoin(learners, eq(learners.userId, users.id))
    .where(eq(users.id, session.session.userId));
  if (!row) return null;
  const user = row.user as SessionUser;
  return { user, session: session.session, learner: row.learner ?? null, isAdmin: isAdminUser(user) };
}

export type Viewer = NonNullable<Awaited<ReturnType<typeof getViewer>>>;
/** Signed in and onboarded. */
export type Learner = Viewer & { learner: NonNullable<Viewer["learner"]> };

export async function requireUser(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) fail(401, "Sign in to do that.", "signed_out");
  return v!;
}

/** Signed in and finished onboarding (has an accent, goal, level and daily goal). */
export async function requireLearner(): Promise<Learner> {
  const v = await requireUser();
  if (!v.learner) fail(403, "Finish setting up first.", "not_onboarded");
  return v as Learner;
}

export async function requireAdmin(): Promise<Viewer> {
  const v = await requireUser();
  if (!v.isAdmin) fail(403, "Admins only.", "not_admin");
  return v;
}

/* ── Requests ─────────────────────────────────────────────────────── */

export async function readJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    fail(400, "The request body isn't valid JSON.", "bad_json");
  }
  return schema.parse(body);
}

export function readQuery<T extends z.ZodType>(req: Request, schema: T): z.infer<T> {
  return schema.parse(Object.fromEntries(new URL(req.url).searchParams));
}

/**
 * Wraps a route handler: turns thrown errors into JSON replies, and refuses writes
 * that come from another site (cookies are SameSite=Lax already; this is a second lock).
 */
export function handle<A extends unknown[]>(fn: (req: Request, ...rest: A) => Promise<unknown>) {
  return async (req: Request, ...rest: A) => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") checkOrigin(req);
      const out = await fn(req, ...rest);
      if (out instanceof Response) return out;
      return NextResponse.json(out ?? { ok: true });
    } catch (e) {
      return errorReply(e);
    }
  };
}

function checkOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    if (new URL(origin).host !== host) fail(403, "Cross-site requests are not allowed.", "bad_origin");
  } catch (e) {
    if (e instanceof HttpError) throw e;
    fail(403, "Cross-site requests are not allowed.", "bad_origin");
  }
}

export function errorReply(e: unknown) {
  if (e instanceof HttpError) return NextResponse.json({ error: e.code, message: e.message }, { status: e.status });
  if (e instanceof ZodError) {
    const first = e.issues[0];
    const where = first?.path.length ? `${first.path.join(".")}: ` : "";
    return NextResponse.json({ error: "invalid", message: `${where}${first?.message ?? "Invalid request."}` }, { status: 400 });
  }
  // Two requests racing for something unique (a username, say): the loser gets a clear answer, not a 500.
  const pg = (e as { cause?: { code?: string } })?.cause ?? (e as { code?: string });
  if (pg?.code === "23505") {
    return NextResponse.json({ error: "conflict", message: "That was just taken, or it already exists. Refresh and try again." }, { status: 409 });
  }
  console.error(e);
  return NextResponse.json({ error: "server_error", message: "Something went wrong on our side. Try again." }, { status: 500 });
}

/* ── Rate limits for our own endpoints ───────────────────────────── */

export function clientIp(req: Request) {
  return req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

/**
 * At most `max` calls per `windowSec` for a key, counted in the database so every server
 * instance shares the count. Throws 429 when over.
 */
export async function limit(key: string, max: number, windowSec: number) {
  if (process.env.AUTH_RATE_LIMIT === "off" && !process.env.VERCEL) return;
  const now = Date.now();
  const id = `api:${key}`;
  // A window starts with its first request; `last_request` holds that moment.
  const expired = sql`${rateLimit.lastRequest} < ${now - windowSec * 1000}`;
  // One statement, so requests arriving together can't all read the same count and slip through.
  const [row] = await db.insert(rateLimit).values({ id, key: id, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimit.count} + 1 end`,
        lastRequest: sql`case when ${expired} then ${now} else ${rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: rateLimit.count });
  if (row.count > max) fail(429, "Too many tries. Wait a little and try again.", "rate_limited");
}

/**
 * Adds `by` to a named counter and returns the new total, in one statement, so two requests
 * can't both see the last free slot. Counters live beside the rate limits.
 */
export async function bump(key: string, by = 1) {
  const id = `count:${key}`;
  const [row] = await db.insert(rateLimit).values({ id, key: id, count: by, lastRequest: Date.now() })
    .onConflictDoUpdate({ target: rateLimit.key, set: { count: sql`${rateLimit.count} + ${by}`, lastRequest: Date.now() } })
    .returning({ count: rateLimit.count });
  return row.count;
}

/** A counter's current total (0 if it was never bumped). */
export async function counted(key: string) {
  const [row] = await db.select({ count: rateLimit.count }).from(rateLimit).where(eq(rateLimit.key, `count:${key}`));
  return row?.count ?? 0;
}
