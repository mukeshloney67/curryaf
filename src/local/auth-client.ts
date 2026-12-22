/**
 * The browser's sign-in client for the local edition, standing in for src/lib/auth-client.ts
 * (Better Auth's client). Same method names and { data, error } results, so the sign-up, log-in
 * and settings screens work unchanged. Email and password only: Google, phone codes and emails
 * need a server.
 *
 * Passwords are salted and hashed with SHA-256 before they're stored. Everything stays in this
 * browser; nothing is sent anywhere.
 */
import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { account, session as sessions, user as users } from "@/server/db/schema";
import { getToken, setToken } from "./session-store";

type Err = { status: number; code: string; message: string };
type Result<T> = { data: T | null; error: Err | null };

const ok = <T,>(data: T): Result<T> => ({ data, error: null });
const no = <T = never,>(status: number, code: string, message: string): Result<T> => ({ data: null, error: { status, code, message } });
const needsServer = <T = never,>() => no<T>(501, "NOT_IN_PREVIEW", "That needs the hosted app. This preview runs entirely in your browser.");

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const random = (n = 16) => hex(crypto.getRandomValues(new Uint8Array(n)).buffer);

async function hash(password: string, salt = random()) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${password}`));
  return `${salt}:${hex(digest)}`;
}

async function matches(password: string, stored: string | null) {
  if (!stored) return false;
  const [salt] = stored.split(":");
  return (await hash(password, salt)) === stored;
}

async function startSession(userId: string) {
  const token = random(24);
  await db.insert(sessions).values({ id: random(12), token, userId, expiresAt: new Date(Date.now() + 30 * 86_400_000), userAgent: navigator.userAgent.slice(0, 200) });
  setToken(token);
}

async function currentUserId() {
  const token = getToken();
  if (!token) return null;
  const [s] = await db.select({ userId: sessions.userId }).from(sessions).where(eq(sessions.token, token));
  return s?.userId ?? null;
}

export const toE164 = (digits: string) => `+91${digits.replace(/\D/g, "").slice(-10)}`;

export const authClient = {
  signUp: {
    async email({ email, password, name }: { email: string; password: string; name: string; callbackURL?: string }) {
      const e = email.trim().toLowerCase();
      if (password.length < 8) return no(400, "PASSWORD_TOO_SHORT", "Use at least 8 characters.");
      const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, e));
      if (taken) return no(422, "USER_ALREADY_EXISTS", "There's already an account with that email.");
      const id = random(12);
      // Everyone who signs up in their own browser can open the admin panel too, to see all of it.
      await db.insert(users).values({ id, name: name.trim() || "New learner", email: e, emailVerified: true, role: "admin" });
      await db.insert(account).values({ id: random(12), accountId: id, providerId: "credential", userId: id, password: await hash(password) });
      await startSession(id);
      return ok({ user: { id, email: e, name } });
    },
  },
  signIn: {
    async email({ email, password }: { email: string; password: string; callbackURL?: string }) {
      const [u] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase()));
      const [a] = u ? await db.select().from(account).where(and(eq(account.userId, u.id), eq(account.providerId, "credential"))) : [];
      if (!u || !(await matches(password, a?.password ?? null))) return no(401, "INVALID_EMAIL_OR_PASSWORD", "That email and password don't match.");
      await startSession(u.id);
      return ok({ user: { id: u.id, email: u.email, name: u.name } });
    },
    async social(_o: unknown) {
      return needsServer();
    },
  },
  async signOut() {
    const token = getToken();
    if (token) await db.delete(sessions).where(eq(sessions.token, token)).catch(() => undefined);
    setToken(null);
    return ok({ success: true });
  },
  async changePassword({ currentPassword, newPassword }: { currentPassword: string; newPassword: string; revokeOtherSessions?: boolean }) {
    const id = await currentUserId();
    if (!id) return no(401, "UNAUTHORIZED", "Log in again to change your password.");
    const [a] = await db.select().from(account).where(and(eq(account.userId, id), eq(account.providerId, "credential")));
    if (!(await matches(currentPassword, a?.password ?? null))) return no(400, "INVALID_PASSWORD", "Invalid password");
    if (newPassword.length < 8) return no(400, "PASSWORD_TOO_SHORT", "Use at least 8 characters.");
    await db.update(account).set({ password: await hash(newPassword), updatedAt: new Date() }).where(eq(account.id, a!.id));
    return ok({ status: true });
  },
  phoneNumber: {
    sendOtp: async (_o: unknown) => needsServer(),
    verify: async (_o: unknown) => needsServer(),
  },
  requestPasswordReset: async (_o: unknown) => needsServer(),
  resetPassword: async (_o: unknown) => needsServer(),
  sendVerificationEmail: async (_o: unknown) => needsServer(),
  linkSocial: async (_o: unknown) => needsServer(),
};
