/** The learner's account: onboarding, profile and settings, saved words, data export and deletion. */
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { googleEnabled, PHONE_EMAIL_DOMAIN } from "../auth";
import { aiReady } from "../ai";
import { db } from "../db";
import * as t from "../db/schema";
import { emailMode } from "../email";
import { fail, type Learner, type Viewer } from "../http";
import { currentPlan } from "../plans";
import { phoneOtpMode } from "../sms";
import { grantOnce, levelFor } from "./aura";
import { perAccent, streakOf, todayMinutes, weekMinutes } from "./stats";
import { itemsById, shape } from "./content";
import { notify, unreadCount } from "./notify";

export const GOALS = ["confidence", "pronunciation", "natives", "abroad", "work", "travel", "everyday", "fun"] as const;
export const LEVELS = ["beginner", "elementary", "intermediate", "upper", "advanced", "unsure"] as const;
export const AVATARS = ["#7C5CFF", "#DA3224", "#2D4EF5", "#E0A300", "#1E8466", "#FF6A1A"] as const;
export const JOIN_AURA = 50;

export const DEFAULT_PREFS: t.LearnerPrefs = {
  reduceMotion: false, sounds: true, reminders: true, reminderTime: "19:30", transcripts: true, speed: 1, weeklyEmail: false, leaderboard: true,
};

const accent = z.enum(["au", "uk", "us"]);
export const nameSchema = z.string().trim().min(1, "Tell us what to call you.").max(40);
export const handleSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9._]{3,20}$/, "Usernames are 3–20 letters, numbers, dots or underscores.");
export const prefsSchema = z.object({
  reduceMotion: z.boolean(), sounds: z.boolean(), reminders: z.boolean(),
  reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time like 19:30."),
  transcripts: z.boolean(), speed: z.number().min(0.5).max(1.5), weeklyEmail: z.boolean(), leaderboard: z.boolean(),
});

export const onboardingInput = z.object({
  name: nameSchema.optional(),
  accent, exploreAll: z.boolean().default(false),
  goal: z.enum(GOALS), level: z.enum(LEVELS),
  minutes: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(30)]),
});

export const learnerPatch = z.object({
  name: nameSchema, handle: handleSchema, avatar: z.enum(AVATARS), accent, exploreAll: z.boolean(),
  goal: z.enum(GOALS), level: z.enum(LEVELS), dailyMinutes: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(30)]),
  prefs: prefsSchema.partial(),
}).partial();

/** "Maya Rao" → "maya.rao", with digits added if that's taken. */
async function freeHandle(name: string) {
  const base = name.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, "").trim().replace(/\s+/g, ".").slice(0, 16) || "learner";
  for (let i = 0; i < 20; i++) {
    const candidate = (i === 0 && base.length >= 3 ? base : `${base}${Math.floor(10 + Math.random() * (i < 10 ? 90 : 9990))}`).slice(0, 20);
    const [hit] = await db.select({ id: t.learners.userId }).from(t.learners).where(eq(t.learners.handle, candidate));
    if (!hit) return candidate;
  }
  return `${base.slice(0, 12)}${Date.now() % 100000}`;
}

/** Onboarding's last step. Creates the learner once; running it again just updates the answers. */
export async function onboard(v: Viewer, input: z.infer<typeof onboardingInput>) {
  if (input.name) await db.update(t.user).set({ name: input.name, updatedAt: new Date() }).where(eq(t.user.id, v.user.id));
  const answers = { accent: input.accent, exploreAll: input.exploreAll, goal: input.goal, level: input.level, dailyMinutes: input.minutes };
  if (v.learner) {
    await db.update(t.learners).set({ ...answers, updatedAt: new Date() }).where(eq(t.learners.userId, v.user.id));
    return { created: false };
  }
  const name = input.name ?? (v.user.name && !["New student", "New learner"].includes(v.user.name) ? v.user.name : "learner");
  const handle = await freeHandle(name);
  const avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
  await db.insert(t.learners).values({ userId: v.user.id, handle, avatar, prefs: DEFAULT_PREFS, ...answers }).onConflictDoNothing();
  await grantOnce(v.user.id, "joined", JOIN_AURA, "Joined CurryAF");
  await notify(v.user.id, "welcome", { kind: "welcome", title: "Welcome to CurryAF", body: "Your path is ready. Your first lesson takes about five minutes.", href: "/home", icon: "sparkle", tone: "aura" });
  return { created: true };
}

export async function updateLearner(v: Viewer, patch: z.infer<typeof learnerPatch>) {
  if (!v.learner) fail(403, "Finish setting up first.", "not_onboarded");
  if (patch.handle && patch.handle !== v.learner!.handle) {
    const [taken] = await db.select({ id: t.learners.userId }).from(t.learners).where(and(eq(t.learners.handle, patch.handle), ne(t.learners.userId, v.user.id)));
    if (taken) fail(409, "That username is taken.", "handle_taken");
  }
  const { name, prefs, ...rest } = patch;
  if (name) await db.update(t.user).set({ name, updatedAt: new Date() }).where(eq(t.user.id, v.user.id));
  const set: Partial<typeof t.learners.$inferInsert> = { ...rest };
  if (prefs) set.prefs = { ...DEFAULT_PREFS, ...v.learner!.prefs, ...prefs };
  if (Object.keys(set).length) await db.update(t.learners).set({ ...set, updatedAt: new Date() }).where(eq(t.learners.userId, v.user.id));
}

/** Real email only: phone sign-ups get a placeholder address that never receives mail. */
const realEmail = (email: string) => (email.endsWith(PHONE_EMAIL_DOMAIN) ? null : email);

export const signInOptions = () => ({
  google: googleEnabled(),
  phone: phoneOtpMode() !== "off",
  phoneDev: phoneOtpMode() === "console",
  /** Whether password-reset emails can go out (or print, in development). */
  email: emailMode() !== "off",
});

/** Who is signed in: account, learner profile, plan and sign-in options. Works signed out too. */
export async function me(v: Viewer | null) {
  const auth = signInOptions();
  if (!v) return { signedIn: false as const, auth, ai: aiReady() };
  const accounts = await db.select({ providerId: t.account.providerId }).from(t.account).where(eq(t.account.userId, v.user.id));
  const plan = await currentPlan(v.user.id);
  const l = v.learner;
  return {
    signedIn: true as const,
    auth,
    ai: aiReady(),
    isAdmin: v.isAdmin,
    user: {
      id: v.user.id,
      name: ["New student", "New learner"].includes(v.user.name) ? "" : v.user.name,
      email: realEmail(v.user.email),
      emailVerified: v.user.emailVerified,
      phone: v.user.phoneNumber?.replace(/^\+91/, "") ?? null,
      google: accounts.some((a) => a.providerId === "google"),
      password: accounts.some((a) => a.providerId === "credential"),
    },
    learner: l && {
      handle: l.handle, avatar: l.avatar, accent: l.accent, exploreAll: l.exploreAll, goal: l.goal, level: l.level,
      dailyMinutes: l.dailyMinutes, prefs: { ...DEFAULT_PREFS, ...l.prefs }, joined: l.createdAt.toISOString(),
    },
    plan,
    unread: await unreadCount(v.user.id),
    glance: l ? await glance(v.user.id) : null,
  };
}

/** The numbers the app header shows on every page: streak, today's minutes, and each track's progress. */
async function glance(userId: string) {
  const [streak, today, week, tracks, level, words, badges] = await Promise.all([
    streakOf(userId), todayMinutes(userId), weekMinutes(userId), perAccent(userId), levelFor(userId),
    db.$count(t.learnedItems, eq(t.learnedItems.userId, userId)), db.$count(t.badgesEarned, eq(t.badgesEarned.userId, userId)),
  ]);
  const pct = (a: "au" | "uk" | "us") => (tracks[a].total ? tracks[a].done / tracks[a].total : 0);
  return { streak: streak.current, best: streak.best, doneToday: streak.doneToday, todayMinutes: today, week: week.week, weekday: week.today, tracks: { au: pct("au"), uk: pct("uk"), us: pct("us") }, level, words, badges };
}

/* ── Saved words ──────────────────────────────────────────────────── */

export async function savedList(userId: string) {
  const rows = await db.select({ s: t.savedItems, i: t.items }).from(t.savedItems).innerJoin(t.items, eq(t.items.id, t.savedItems.itemId))
    .where(eq(t.savedItems.userId, userId)).orderBy(desc(t.savedItems.createdAt));
  return rows.map(({ s, i }) => ({ id: i.id, type: i.type, accent: i.accent, item: shape(i), savedAt: s.createdAt.toISOString() }));
}

export async function setSaved(userId: string, itemId: string, on: boolean) {
  if (on) {
    const found = await itemsById([itemId]);
    if (!found.size) fail(404, "We can't find that word.", "not_found");
    await db.insert(t.savedItems).values({ userId, itemId }).onConflictDoNothing();
  } else {
    await db.delete(t.savedItems).where(and(eq(t.savedItems.userId, userId), eq(t.savedItems.itemId, itemId)));
  }
  return { ids: (await db.select({ id: t.savedItems.itemId }).from(t.savedItems).where(eq(t.savedItems.userId, userId))).map((r) => r.id) };
}

export async function savedIds(userId: string) {
  return (await db.select({ id: t.savedItems.itemId }).from(t.savedItems).where(eq(t.savedItems.userId, userId))).map((r) => r.id);
}

/* ── Data export and deletion ─────────────────────────────────────── */

/** Everything we hold about the learner, as one JSON file. */
export async function exportData(v: Viewer) {
  const id = v.user.id;
  const by = <T extends { userId: unknown }>(table: T) => db.select().from(table as never).where(eq((table as unknown as { userId: never }).userId, id));
  const [progress, practice, speech, learned, saved, reviews, daily, badges, conversations, aura, orders, memberships] = await Promise.all([
    by(t.lessonProgress), by(t.practiceLog), by(t.speechAttempts), by(t.learnedItems), by(t.savedItems), by(t.reviews),
    by(t.dailyDone), by(t.badgesEarned), by(t.conversations), by(t.auraEvents), by(t.orders), by(t.memberships),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    account: { name: v.user.name, email: realEmail(v.user.email), phone: v.user.phoneNumber ?? null },
    learner: v.learner,
    progress, practice, speech, learned, saved, reviews, daily, badges, conversations, aura, orders, memberships,
  };
}

/** Removes Google sign-in, but only while another way in remains, so nobody locks themselves out. */
export async function unlinkGoogle(v: Viewer) {
  const accounts = await db.select({ providerId: t.account.providerId }).from(t.account).where(eq(t.account.userId, v.user.id));
  const password = accounts.some((a) => a.providerId === "credential");
  const phone = !!v.user.phoneNumber && !!v.user.phoneNumberVerified && phoneOtpMode() !== "off";
  if (!password && !phone) fail(409, "Google is your only way to sign in, so it has to stay connected. Set a password first.", "last_sign_in");
  await db.delete(t.account).where(and(eq(t.account.userId, v.user.id), eq(t.account.providerId, "google")));
  return { google: false };
}

/** Deletes the account and everything that belongs to it. Payment records stay, unlinked, as tax law requires. */
export async function deleteAccount(v: Viewer) {
  await db.execute(sql`delete from "user" where id = ${v.user.id}`);
}

export type { Learner };
