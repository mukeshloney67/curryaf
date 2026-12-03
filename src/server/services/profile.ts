/** The signed-in student's account: profile, preferences, plan, data export and deletion. */
import { and, eq, ne, sql } from "drizzle-orm";
import { istDayStart, longDay } from "../time";
import { z } from "zod";
import { DISTRICTS } from "@/data/sample";
import { googleEnabled, PHONE_EMAIL_DOMAIN } from "../auth";
import { db } from "../db";
import * as t from "../db/schema";
import { fail, type Viewer } from "../http";
import { currentPlan } from "../plans";
import { phoneOtpMode } from "../sms";
import { grantOnce } from "./aura";
import { seasonOf } from "./league";

export const GOALS = ["chill", "serious", "unhinged"] as const;
export const AVATARS = ["#FF8AD1", "#D4FF3F", "#2F5BFF", "#FF6A2B", "#B9A6FF"] as const;
export const DEFAULT_PREFS: t.Prefs = { drop: true, streak: true, league: false, calm: false, lite: false, sound: true, time: "7:00 AM" };
export const JOIN_AURA = 50;

const examNames = async () => (await db.select({ name: t.exams.name }).from(t.exams)).map((e) => e.name);

export const nameSchema = z.string().trim().min(1, "Tell us what to call you.").max(40);
export const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9._]{3,20}$/, "Usernames are 3–20 letters, numbers, dots or underscores.");
export const prefsSchema = z.object({
  drop: z.boolean(), streak: z.boolean(), league: z.boolean(), calm: z.boolean(), lite: z.boolean(), sound: z.boolean(),
  time: z.string().regex(/^(1[0-2]|[1-9]):[0-5]\d (AM|PM)$/, "Pick a time like 7:00 AM."),
});

export const profileInput = z.object({
  name: nameSchema,
  avatar: z.enum(AVATARS),
  district: z.enum(DISTRICTS as [string, ...string[]]),
  exam: z.string().min(1).max(40),
  goal: z.enum(GOALS),
});

export const profilePatch = z.object({
  name: nameSchema, username: usernameSchema, avatar: z.enum(AVATARS),
  district: z.enum(DISTRICTS as [string, ...string[]]), exam: z.string().min(1).max(40), goal: z.enum(GOALS),
  prefs: prefsSchema,
}).partial();

async function checkExam(exam: string) {
  if (!(await examNames()).includes(exam)) fail(400, "Pick an exam from the list.");
}

/** "Zoya" in Srinagar → "zoya.sri", with digits added if that's taken. */
async function freeUsername(name: string, district: string) {
  const base = `${name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").slice(0, 14) || "aspirant"}.${district.slice(0, 3).toLowerCase()}`;
  for (let i = 0; i < 20; i++) {
    const candidate = i === 0 ? base : `${base}${Math.floor(10 + Math.random() * (i < 10 ? 90 : 9990))}`;
    const [hit] = await db.select({ id: t.profiles.userId }).from(t.profiles).where(eq(t.profiles.username, candidate));
    if (!hit) return candidate;
  }
  return `${base}${Date.now() % 100000}`;
}

/** The "vibe check" step of sign-up. Creates the profile once; later calls just update it. */
export async function completeSignup(v: Viewer, input: z.infer<typeof profileInput>) {
  // Already signed up: same rules as editing the profile (a district move counts against the season).
  if (v.profile) return updateProfile(v, input);
  await checkExam(input.exam);
  await db.update(t.user).set({ name: input.name, updatedAt: new Date() }).where(eq(t.user.id, v.user.id));
  const username = await freeUsername(input.name, input.district);
  await db.insert(t.profiles).values({
    userId: v.user.id, username, avatar: input.avatar, district: input.district, exam: input.exam, goal: input.goal, prefs: DEFAULT_PREFS,
  }).onConflictDoNothing();
  await grantOnce(v.user.id, "joined", JOIN_AURA, "Joined CurryAF");
}

/** A district move is allowed once per league season, because the student's season aura moves with them. */
export function districtLock(changedAt: Date | null) {
  const season = seasonOf();
  if (!changedAt || changedAt < istDayStart(season.start)) return null;
  return { until: season.end };
}

export async function updateProfile(v: Viewer, patch: z.infer<typeof profilePatch>) {
  if (!v.profile) fail(403, "Finish signing up first.", "no_profile");
  if (patch.exam) await checkExam(patch.exam);
  const moving = patch.district !== undefined && patch.district !== v.profile!.district;
  if (moving) {
    const lock = districtLock(v.profile!.districtChangedAt);
    if (lock) fail(409, `You've already switched district this season. You can switch again from ${longDay(lock.until)}.`, "district_locked");
  }
  if (patch.username && patch.username !== v.profile!.username) {
    const [taken] = await db.select({ id: t.profiles.userId }).from(t.profiles)
      .where(and(eq(t.profiles.username, patch.username), ne(t.profiles.userId, v.user.id)));
    if (taken) fail(409, "That username is taken.", "username_taken");
  }
  const { name, ...rest } = patch;
  if (name) await db.update(t.user).set({ name, updatedAt: new Date() }).where(eq(t.user.id, v.user.id));
  if (!moving) delete rest.district;
  if (Object.keys(rest).length) {
    await db.update(t.profiles).set({ ...rest, ...(moving ? { districtChangedAt: new Date() } : {}), updatedAt: new Date() }).where(eq(t.profiles.userId, v.user.id));
  }
}

/** Real email only: phone sign-ups get a placeholder address that never receives mail. */
const realEmail = (email: string) => (email.endsWith(PHONE_EMAIL_DOMAIN) ? null : email);

export async function me(v: Viewer | null) {
  const auth = { phoneEnabled: phoneOtpMode() !== "off", phoneDev: phoneOtpMode() === "console", googleEnabled: googleEnabled() };
  if (!v) return { signedIn: false as const, auth };
  const accounts = await db.select({ providerId: t.account.providerId }).from(t.account).where(eq(t.account.userId, v.user.id));
  const plan = await currentPlan(v.user.id);
  return {
    signedIn: true as const,
    auth,
    isAdmin: v.isAdmin,
    user: {
      id: v.user.id,
      name: v.user.name === "New student" && !v.profile ? "" : v.user.name,
      email: realEmail(v.user.email),
      phone: v.user.phoneNumber?.replace(/^\+91/, "") ?? null,
      google: accounts.some((a) => a.providerId === "google"),
    },
    profile: v.profile && {
      username: v.profile.username, avatar: v.profile.avatar, district: v.profile.district,
      exam: v.profile.exam, goal: v.profile.goal, prefs: { ...DEFAULT_PREFS, ...v.profile.prefs },
      /** Set when the district can't change again until that day (once per league season). */
      districtLockedUntil: districtLock(v.profile.districtChangedAt)?.until ?? null,
    },
    plan,
  };
}

/** Everything we hold about the student, as one JSON file. */
export async function exportData(v: Viewer) {
  const id = v.user.id;
  const [attempts, answers, aura, bookmarks, learned, orders, memberships, reports] = await Promise.all([
    db.select().from(t.attempts).where(eq(t.attempts.userId, id)),
    db.select({ a: t.attemptAnswers }).from(t.attemptAnswers).innerJoin(t.attempts, eq(t.attempts.id, t.attemptAnswers.attemptId)).where(eq(t.attempts.userId, id)),
    db.select().from(t.auraEvents).where(eq(t.auraEvents.userId, id)),
    db.select().from(t.bookmarks).where(eq(t.bookmarks.userId, id)),
    db.select().from(t.notesLearned).where(eq(t.notesLearned.userId, id)),
    db.select().from(t.orders).where(eq(t.orders.userId, id)),
    db.select().from(t.memberships).where(eq(t.memberships.userId, id)),
    db.select().from(t.questionReports).where(eq(t.questionReports.userId, id)),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    account: { name: v.user.name, email: realEmail(v.user.email), phone: v.user.phoneNumber ?? null },
    profile: v.profile,
    attempts, answers: answers.map((r) => r.a), aura, bookmarks, notesLearned: learned, orders, memberships, reports,
  };
}

/** Removes Google sign-in, but only while the phone number can still sign in, so nobody locks themselves out. */
export async function unlinkGoogle(v: Viewer) {
  if (!v.user.phoneNumber || !v.user.phoneNumberVerified || phoneOtpMode() === "off") {
    fail(409, "Google is your only way to sign in, so it has to stay connected.", "last_sign_in");
  }
  await db.delete(t.account).where(and(eq(t.account.userId, v.user.id), eq(t.account.providerId, "google")));
  return { google: false };
}

/** Deletes the account and everything that belongs to it. Payment records stay, unlinked, as tax law requires. */
export async function deleteAccount(v: Viewer) {
  await db.execute(sql`delete from "user" where id = ${v.user.id}`);
}
