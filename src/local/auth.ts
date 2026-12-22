/**
 * Sign-in for the local edition, standing in for src/server/auth.ts (Better Auth). Accounts,
 * passwords and sessions are real rows in the in-browser database; the session token lives in
 * localStorage. Google and phone sign-in need a server, so they're off here.
 */
import { eq } from "drizzle-orm";
import { db } from "./db";
import { session as sessions, user as users } from "@/server/db/schema";
import { getToken, setToken } from "./session-store";

export const PHONE_RE = /^\+91[6-9]\d{9}$/;
export const PHONE_EMAIL_DOMAIN = "@phone.curryaf.invalid";
export const googleEnabled = () => false;

async function getSession() {
  const token = getToken();
  if (!token) return null;
  const [row] = await db.select({ session: sessions, user: users }).from(sessions).innerJoin(users, eq(users.id, sessions.userId)).where(eq(sessions.token, token));
  if (!row || row.session.expiresAt < new Date()) return null;
  return row;
}

async function signOut() {
  const token = getToken();
  if (token) await db.delete(sessions).where(eq(sessions.token, token)).catch(() => undefined);
  setToken(null);
}

export const auth = {
  api: { getSession: async (_o?: unknown) => getSession(), signOut: async (_o?: unknown) => signOut() },
  handler: async () => new Response(null, { status: 404 }),
};
