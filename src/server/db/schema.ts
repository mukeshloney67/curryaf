/**
 * The database: Better Auth's tables first, then CurryAF's own. Tables from the earlier exam-prep
 * product live in legacy.ts. Change a table here, then run `npm run db:generate` to write a migration.
 */
import {
  bigint, boolean, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, real, smallint, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";

/** Every table has row-level security on and no policies, so Supabase's public API can't read or write it. Our server connects as the table owner. */
const table = ((...args: Parameters<typeof pgTable>) => pgTable(...args).enableRLS()) as typeof pgTable;

const now = () => timestamp({ withTimezone: true }).notNull().defaultNow();

/* ── Better Auth ──────────────────────────────────────────────────── */

export const user = table("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: now(),
  updatedAt: now(),
  phoneNumber: text("phone_number").unique(),
  phoneNumberVerified: boolean("phone_number_verified"),
  /** "student" or "admin". Set on the server only. */
  role: text("role").notNull().default("student"),
});

export const session = table("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: now(),
  updatedAt: now(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
}, (t) => [index("session_user_idx").on(t.userId)]);

export const account = table("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: now(),
  updatedAt: now(),
}, (t) => [index("account_user_idx").on(t.userId)]);

export const verification = table("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: now(),
  updatedAt: now(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

/** Better Auth's rate-limit counters, kept in the database so every server instance shares them. */
export const rateLimit = table("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/**
 * Aura from things other than answering: joining, quests, bonuses. Aura from answers lives on
 * each attempt (attempts.aura), so a student's total is the sum of both.
 */
export const auraEvents = table("aura_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  reason: text("reason").notNull(),
  /** Stops the same bonus being paid twice, e.g. "quest:fix:2026-12-03". */
  key: text("key").notNull(),
  createdAt: now(),
}, (t) => [
  index("aura_user_idx").on(t.userId, t.createdAt),
  index("aura_created_idx").on(t.createdAt),
  uniqueIndex("aura_once_idx").on(t.userId, t.key),
]);

/* ── Messages ───────────────────────────────────────────────────── */

export const contactMessages = table("contact_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  contact: text("contact").notNull(),
  topic: text("topic").notNull(),
  message: text("message").notNull(),
  handledAt: timestamp("handled_at", { withTimezone: true }),
  createdAt: now(),
});

/* ── Payments and plans ───────────────────────────────────────────── */

export const productEnum = pgEnum("product", ["pro_month", "pro_year", "pack"]);
export const orderStatusEnum = pgEnum("order_status", ["created", "paid", "failed"]);

/** One Razorpay order per checkout. */
export const orders = table("orders", {
  id: text("id").primaryKey(),
  /** Kept (unlinked) when an account is deleted: payment records must be retained for tax. */
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  product: productEnum("product").notNull(),
  exam: text("exam"),
  /** In paise. */
  amount: integer("amount").notNull(),
  currency: text("currency").notNull().default("INR"),
  status: orderStatusEnum("status").notNull().default("created"),
  paymentId: text("payment_id"),
  method: text("method"),
  createdAt: now(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
}, (t) => [index("orders_user_idx").on(t.userId)]);

export const planTierEnum = pgEnum("plan_tier", ["pro", "pack"]);

/** Paid access. Payments are one-off, so a plan simply ends; paying again extends it. */
export const memberships = table("memberships", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  tier: planTierEnum("tier").notNull(),
  billing: text("billing").notNull(),
  exam: text("exam"),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  orderId: text("order_id").unique().references(() => orders.id, { onDelete: "set null" }),
  createdAt: now(),
}, (t) => [index("memberships_user_idx").on(t.userId, t.endsAt)]);

/* ── Admin ────────────────────────────────────────────────────────── */

export const adminLog = table("admin_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
  text: text("text").notNull(),
  color: text("color").notNull(),
  createdAt: now(),
});

/** Small named settings, such as the AI limits. */
export const settings = table("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: now(),
});

/** One row per AI call, for the spend meter and the monthly cap. */
export const aiUsage = table("ai_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  job: text("job").notNull(),
  model: text("model").notNull(),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  /** In rupees. */
  cost: real("cost").notNull().default(0),
  ok: boolean("ok").notNull().default(true),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: now(),
}, (t) => [index("ai_usage_created_idx").on(t.createdAt)]);


/* ══ English learning ══════════════════════════════════════════════ */

export const accentEnum = pgEnum("accent", ["au", "uk", "us"]);
export const lessonKindEnum = pgEnum("lesson_kind", ["words", "listen", "sounds", "speak", "slang", "chat", "grammar", "check"]);
export const itemTypeEnum = pgEnum("item_type", ["word", "phrase", "sound", "clip", "scenario", "grammar", "comparison"]);
export const skillEnum = pgEnum("skill", ["lesson", "speaking", "pronunciation", "listening", "vocabulary", "grammar", "slang", "conversation", "review", "challenge"]);

export type LearnerPrefs = {
  reduceMotion: boolean;
  sounds: boolean;
  reminders: boolean;
  /** "19:30", the learner's local time. */
  reminderTime: string;
  transcripts: boolean;
  /** Default playback speed for audio. */
  speed: number;
  weeklyEmail: boolean;
  /** Shown to other learners in the weekly league. */
  leaderboard: boolean;
};

/** One row per learner, made by onboarding. No row means onboarding isn't finished. */
export const learners = table("learners", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  /** Shown in leagues, e.g. "maya.talks". */
  handle: text("handle").notNull().unique(),
  avatar: text("avatar").notNull().default("#7C5CFF"),
  /** The accent home and practice open with. */
  accent: accentEnum("accent").notNull(),
  exploreAll: boolean("explore_all").notNull().default(false),
  goal: text("goal").notNull(),
  level: text("level").notNull(),
  /** Daily goal in minutes: 5, 10, 15 or 30. */
  dailyMinutes: smallint("daily_minutes").notNull().default(10),
  prefs: jsonb("prefs").$type<LearnerPrefs>().notNull(),
  createdAt: now(),
  updatedAt: now(),
});

/* ── Curriculum ───────────────────────────────────────────────────── */

/** Five units per accent, from first words to sounding like a local. */
export const units = table("units", {
  id: text("id").primaryKey(),
  accent: accentEnum("accent").notNull(),
  position: smallint("position").notNull(),
  title: text("title").notNull(),
  blurb: text("blurb").notNull().default(""),
  /** 0–4: First words, Small talk, Everyday life, Real conversations, Sound like a local. */
  stage: smallint("stage").notNull(),
  published: boolean("published").notNull().default(true),
  updatedAt: now(),
}, (t) => [index("units_accent_idx").on(t.accent, t.position)]);

/** A lesson's steps, in order. Items are referenced by id so mistakes can be revised later. */
export type LessonStep =
  | { t: "intro" }
  | { t: "listen"; item: string; text: string; prompt: string; options: string[]; answer: number; why: string }
  | { t: "card"; item: string }
  | { t: "match"; items: string[]; pairs: [string, string][] }
  | { t: "gap"; item?: string; before: string; after: string; options: string[]; answer: number; why: string }
  | { t: "choice"; item?: string; prompt: string; options: string[]; answer: number; why: string }
  | { t: "speak"; item?: string; text: string; meaning: string };

export const lessons = table("lessons", {
  id: text("id").primaryKey(),
  unitId: text("unit_id").notNull().references(() => units.id, { onDelete: "cascade" }),
  accent: accentEnum("accent").notNull(),
  position: smallint("position").notNull(),
  title: text("title").notNull(),
  kind: lessonKindEnum("kind").notNull(),
  minutes: smallint("minutes").notNull().default(5),
  /** Aura for finishing it the first time. */
  aura: smallint("aura").notNull().default(20),
  /** Plus members only. */
  plus: boolean("plus").notNull().default(false),
  summary: text("summary").notNull().default(""),
  /** "You'll learn" bullet points. */
  learn: jsonb("learn").$type<string[]>().notNull().default([]),
  steps: jsonb("steps").$type<LessonStep[]>().notNull().default([]),
  published: boolean("published").notNull().default(true),
  updatedAt: now(),
}, (t) => [index("lessons_unit_idx").on(t.unitId, t.position), index("lessons_accent_idx").on(t.accent)]);

/**
 * Everything else learners meet: words, phrases (slang and expressions), sounds, listening clips,
 * conversation scenarios, grammar patterns and cross-accent comparisons. Each type's `data` has
 * its own shape, checked by src/content/schemas.ts when written.
 */
export const items = table("items", {
  /** "word:knackered", "phrase:no-worries", "clip:uk-cafe"… */
  id: text("id").primaryKey(),
  type: itemTypeEnum("type").notNull(),
  /** Null for items that cover all three accents (sounds, grammar, comparisons). */
  accent: accentEnum("accent"),
  /** What the admin list and search show. */
  title: text("title").notNull(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull(),
  plus: boolean("plus").notNull().default(false),
  published: boolean("published").notNull().default(true),
  position: integer("position").notNull().default(0),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  updatedAt: now(),
}, (t) => [index("items_type_idx").on(t.type, t.accent, t.position)]);

/* ── Learner progress ─────────────────────────────────────────────── */

export const lessonProgress = table("lesson_progress", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  lessonId: text("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
  /** 1–3, from the best run. */
  stars: smallint("stars").notNull(),
  bestCorrect: smallint("best_correct").notNull(),
  total: smallint("total").notNull(),
  completions: integer("completions").notNull().default(1),
  firstDoneAt: now(),
  lastDoneAt: now(),
}, (t) => [primaryKey({ columns: [t.userId, t.lessonId] })]);

/** Every practice session, lesson and challenge: what minutes, streaks and skills are counted from. */
export const practiceLog = table("practice_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  /** The IST day it happened on. */
  day: date("day").notNull(),
  accent: accentEnum("accent"),
  skill: skillEnum("skill").notNull(),
  seconds: integer("seconds").notNull().default(0),
  correct: integer("correct").notNull().default(0),
  total: integer("total").notNull().default(0),
  /** A lesson or item id, when there is one. */
  ref: text("ref"),
  createdAt: now(),
}, (t) => [index("practice_user_day_idx").on(t.userId, t.day), index("practice_created_idx").on(t.createdAt)]);

/** Speaking and pronunciation tries: what was said, and how close it was. */
export const speechAttempts = table("speech_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  ref: text("ref"),
  accent: accentEnum("accent").notNull(),
  target: text("target").notNull(),
  transcript: text("transcript").notNull(),
  /** 0–1. */
  score: real("score").notNull(),
  words: jsonb("words").$type<{ word: string; score: number }[]>().notNull(),
  createdAt: now(),
}, (t) => [index("speech_user_idx").on(t.userId, t.createdAt)]);

/** Words and phrases the learner has met in a finished lesson, or marked as known. */
export const learnedItems = table("learned_items", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  itemId: text("item_id").notNull().references(() => items.id, { onDelete: "cascade" }),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.userId, t.itemId] })]);

export const savedItems = table("saved_items", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  itemId: text("item_id").notNull().references(() => items.id, { onDelete: "cascade" }),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.userId, t.itemId] })]);

/**
 * Spaced repetition: anything the learner got wrong comes back. `box` 0–5 sets how long until it
 * returns (0 tomorrow … 5 in a month); a miss sends it back to box 0.
 */
export const reviews = table("reviews", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  itemId: text("item_id").notNull().references(() => items.id, { onDelete: "cascade" }),
  box: smallint("box").notNull().default(0),
  dueOn: date("due_on").notNull(),
  misses: integer("misses").notNull().default(1),
  hits: integer("hits").notNull().default(0),
  lastSeenAt: now(),
}, (t) => [primaryKey({ columns: [t.userId, t.itemId] }), index("reviews_due_idx").on(t.userId, t.dueOn)]);

/** Daily challenge tasks done, one row per task per IST day. */
export const dailyDone = table("daily_done", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  task: text("task").notNull(),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.userId, t.day, t.task] })]);

export const badgesEarned = table("badges_earned", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  badgeId: text("badge_id").notNull(),
  earnedAt: now(),
}, (t) => [primaryKey({ columns: [t.userId, t.badgeId] })]);

/**
 * The weekly league: learners join a group of up to 20 in their tier the first time they earn aura
 * in a week. The top three move up a tier the next week; the bottom two move down.
 */
export const leagueMembers = table("league_members", {
  /** The Monday (IST) the week starts. */
  week: date("week").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  /** 0 Small Talker … 4 Mic Drop. */
  tier: smallint("tier").notNull(),
  groupNo: integer("group_no").notNull(),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.week, t.userId] }), index("league_group_idx").on(t.week, t.tier, t.groupNo)]);

export const notifications = table("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  /** Stops the same notice being sent twice, e.g. "badge:streak-7". */
  key: text("key").notNull(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  href: text("href"),
  icon: text("icon").notNull().default("bell"),
  tone: text("tone").notNull().default("aura"),
  createdAt: now(),
  readAt: timestamp("read_at", { withTimezone: true }),
}, (t) => [uniqueIndex("notifications_once_idx").on(t.userId, t.key), index("notifications_user_idx").on(t.userId, t.createdAt)]);

export type ChatMessage = { from: "them" | "you"; text: string; at: string };
export type ChatNote = { turn: number; tone: "good" | "tip"; text: string; better?: string };

/** A conversation practice session with an AI (or scripted) partner. */
export const conversations = table("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  scenarioId: text("scenario_id").notNull().references(() => items.id, { onDelete: "cascade" }),
  accent: accentEnum("accent").notNull(),
  /** "ai" when Claude plays the partner, "scripted" when it follows the scenario's script. */
  mode: text("mode").notNull(),
  messages: jsonb("messages").$type<ChatMessage[]>().notNull().default([]),
  notes: jsonb("notes").$type<ChatNote[]>().notNull().default([]),
  goalMet: boolean("goal_met").notNull().default(false),
  startedAt: now(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (t) => [index("conversations_user_idx").on(t.userId, t.startedAt)]);

/* ── Analytics ────────────────────────────────────────────────────── */

/** First-party product analytics: page views and key actions. No third-party trackers. */
export const events = table("events", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  /** A random id kept in the browser, so signed-out visits can be counted without cookies. */
  anon: text("anon"),
  name: text("name").notNull(),
  path: text("path"),
  props: jsonb("props").$type<Record<string, string | number | boolean>>().notNull().default({}),
  createdAt: now(),
}, (t) => [index("events_created_idx").on(t.createdAt), index("events_name_idx").on(t.name, t.createdAt)]);
