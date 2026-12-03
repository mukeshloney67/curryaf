/**
 * The whole database: Better Auth's tables first, then CurryAF's own.
 * Change a table here, then run `npm run db:generate` to write a migration.
 */
import { sql } from "drizzle-orm";
import {
  bigint, boolean, customType, date, index, integer, jsonb, pgEnum, pgSequence, pgTable, primaryKey, real, smallint, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });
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

/* ── Students ─────────────────────────────────────────────────────── */

export type Prefs = { drop: boolean; streak: boolean; league: boolean; calm: boolean; lite: boolean; sound: boolean; time: string };

/** Created by the "vibe check" step of sign-up. No row means the student hasn't finished sign-up. */
export const profiles = table("profiles", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  username: text("username").notNull().unique(),
  avatar: text("avatar").notNull().default("#FF8AD1"),
  district: text("district").notNull(),
  exam: text("exam").notNull(),
  goal: text("goal").notNull().default("serious"),
  prefs: jsonb("prefs").$type<Prefs>().notNull(),
  /** Last time the student moved district. Their season aura moves with them, so it's once a season. */
  districtChangedAt: timestamp("district_changed_at", { withTimezone: true }),
  createdAt: now(),
  updatedAt: now(),
});

/* ── Questions ────────────────────────────────────────────────────── */

export const areaEnum = pgEnum("area", ["jk", "static", "ca", "reasoning", "english"]);
export const difficultyEnum = pgEnum("difficulty", ["easy", "medium", "hard"]);
export const sourceEnum = pgEnum("question_source", ["pyq", "pdf", "typed", "ai"]);
export const statusEnum = pgEnum("question_status", ["live", "draft", "review", "held", "removed"]);

/** Numbers for new questions ("#3000" onwards); the seeded ones keep their old ids. */
export const questionSeq = pgSequence("question_seq", { startWith: 3000 });

export const questions = table("questions", {
  id: text("id").primaryKey(),
  text: text("text").notNull(),
  options: jsonb("options").$type<string[]>().notNull(),
  /** Index into options. */
  correct: smallint("correct").notNull(),
  why: text("why").notNull().default(""),
  hint: text("hint"),
  /** Which part of the site it belongs to. */
  area: areaEnum("area").notNull(),
  /** The admin panel's subject, e.g. "J&K GK" or "Polity". */
  subject: text("subject").notNull(),
  topic: text("topic").notNull(),
  /** A smaller piece of the topic, for "where it's still soft" breakdowns. */
  part: text("part"),
  /** The label on the question card, e.g. "J&K GK · GEOGRAPHY". */
  tag: text("tag").notNull(),
  /** The practice page topic it belongs to, e.g. "jk:geo" or "static:pol". */
  topicKey: text("topic_key"),
  difficulty: difficultyEnum("difficulty").notNull().default("medium"),
  source: sourceEnum("source").notNull(),
  status: statusEnum("status").notNull().default("draft"),
  exam: text("exam"),
  year: text("year"),
  /** Taken from someone else's mock or book: source material only. */
  copied: boolean("copied").notNull().default(false),
  /** The AI may use this question as source material for new ones. */
  aiSource: boolean("ai_source").notNull().default(true),
  /** Which import card or AI job it came from. */
  origin: text("origin"),
  /** Why the question is held or flagged, and what the AI checker said. */
  flag: text("flag"),
  flagNote: text("flag_note"),
  answered: integer("answered").notNull().default(0),
  rightCount: integer("right_count").notNull().default(0),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: now(),
  updatedAt: now(),
  search: tsvector("search").generatedAlwaysAs(
    sql`to_tsvector('english', coalesce(topic, '') || ' ' || coalesce(part, '') || ' ' || coalesce(tag, '') || ' ' || text)`,
  ),
}, (t) => [
  index("questions_area_status_idx").on(t.area, t.status),
  index("questions_topic_key_idx").on(t.topicKey),
  index("questions_pyq_idx").on(t.source, t.exam, t.year),
  index("questions_search_idx").using("gin", t.search),
]);

/** Fifteen questions per day, the same for everyone. Made the first time someone opens the day's drop. */
export const dailyDrops = table("daily_drops", {
  day: date("day").primaryKey(),
  questionIds: text("question_ids").array().notNull(),
  createdAt: now(),
});

/* ── Mock tests ───────────────────────────────────────────────────── */

export const mockTypeEnum = pgEnum("mock_type", ["full", "sectional", "pyq"]);

export type MockSection = { label: string; count: number };

export const mocks = table("mocks", {
  id: text("id").primaryKey(),
  title: text("title").notNull().unique(),
  /** An exam name, or "Any" for mocks open to every exam. */
  exam: text("exam").notNull(),
  type: mockTypeEnum("type").notNull(),
  meta: text("meta").notNull(),
  /** Locked to Pro or that exam's pack. */
  pro: boolean("pro").notNull().default(false),
  durationSec: integer("duration_sec").notNull(),
  sections: jsonb("sections").$type<MockSection[]>().notNull(),
  questionIds: text("question_ids").array().notNull(),
  /** Set for the Sunday live mock: when it opens. */
  liveAt: timestamp("live_at", { withTimezone: true }),
  published: boolean("published").notNull().default(true),
  position: integer("position").notNull().default(0),
  createdAt: now(),
});

export const mockSeats = table("mock_seats", {
  mockId: text("mock_id").notNull().references(() => mocks.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.mockId, t.userId] })]);

/* ── Attempts: every quiz, mock and weak spot run ─────────────────── */

export const attemptKindEnum = pgEnum("attempt_kind", ["daily", "practice", "speed", "mistakes", "saved", "mock", "weakspot"]);

export type AttemptConfig = {
  topic?: string; set?: "jk" | "static" | "ca"; subject?: "jk" | "static" | "ca" | "auto";
  n?: number; heat?: "warm" | "exam" | "brutal"; neg?: boolean; reveal?: "end" | "each";
  /** The mock's title, for mock attempts. */
  title?: string;
  /** Weak spot: questions from nearby topics (left out of the topic breakdown), and how many the AI wrote. */
  extra?: string[];
  ai?: number;
};
export type SectionResult = { label: string; right: number; of: number };

export const attempts = table("attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  kind: attemptKindEnum("kind").notNull(),
  /** The day (daily drop), the mock id (mocks) or the topic (practice and weak spot). */
  ref: text("ref"),
  config: jsonb("config").$type<AttemptConfig>().notNull().default({}),
  questionIds: text("question_ids").array().notNull(),
  /** Shown under the questions when the set isn't exactly what was asked for. */
  notice: text("notice"),
  startedAt: now(),
  /** Answers after this (plus a little grace) don't count. */
  deadlineAt: timestamp("deadline_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  right: integer("right").notNull().default(0),
  wrong: integer("wrong").notNull().default(0),
  skipped: integer("skipped").notNull().default(0),
  score: real("score"),
  aura: integer("aura").notNull().default(0),
  seconds: integer("seconds"),
  sections: jsonb("sections").$type<SectionResult[]>(),
  /** Which question each once-per-quiz power-up was used on. */
  powers: jsonb("powers").$type<{ fifty?: number; hint?: number }>().notNull().default({}),
}, (t) => [
  index("attempts_user_kind_idx").on(t.userId, t.kind, t.startedAt),
  index("attempts_started_idx").on(t.startedAt),
  index("attempts_ref_idx").on(t.kind, t.ref),
  uniqueIndex("attempts_one_daily_idx").on(t.userId, t.ref).where(sql`kind = 'daily'`),
]);

export const attemptAnswers = table("attempt_answers", {
  attemptId: uuid("attempt_id").notNull().references(() => attempts.id, { onDelete: "cascade" }),
  idx: smallint("idx").notNull(),
  questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  /** "a"–"d", or null for a skip. */
  pick: text("pick"),
  correct: boolean("correct"),
  usedFifty: boolean("used_fifty").notNull().default(false),
  usedHint: boolean("used_hint").notNull().default(false),
  /** Marked for review in the exam hall. */
  marked: boolean("marked").notNull().default(false),
  answeredAt: now(),
}, (t) => [
  primaryKey({ columns: [t.attemptId, t.idx] }),
  index("attempt_answers_question_idx").on(t.questionId),
]);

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

export const bookmarks = table("bookmarks", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.userId, t.questionId] })]);

/** Topic notes the student marked as learned, by page address. */
export const notesLearned = table("notes_learned", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  href: text("href").notNull(),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.userId, t.href] })]);

export const questionReports = table("question_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  reason: text("reason").notNull(),
  createdAt: now(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
}, (t) => [
  index("reports_open_idx").on(t.questionId).where(sql`resolved_at is null`),
  uniqueIndex("reports_one_per_user_idx").on(t.questionId, t.userId).where(sql`resolved_at is null`),
]);

/* ── Content: current affairs and exam dates ─────────────────────── */

export const currentAffairs = table("current_affairs", {
  id: uuid("id").primaryKey().defaultRandom(),
  day: date("day").notNull(),
  category: text("category").notNull(),
  headline: text("headline").notNull(),
  summary: text("summary").notNull(),
  angle: text("angle").notNull(),
  position: integer("position").notNull().default(0),
  createdAt: now(),
}, (t) => [index("ca_day_idx").on(t.day)]);

export const caOneLiners = table("ca_one_liners", {
  id: uuid("id").primaryKey().defaultRandom(),
  day: date("day").notNull(),
  text: text("text").notNull(),
  position: integer("position").notNull().default(0),
}, (t) => [index("ca_lines_day_idx").on(t.day)]);

/** Exam dates from the official JKSSB notifications, for the dashboard countdown. */
export const exams = table("exams", {
  name: text("name").primaryKey(),
  examDate: date("exam_date"),
  notificationUrl: text("notification_url"),
  updatedAt: now(),
});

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

export const importStatusEnum = pgEnum("import_status", ["uploaded", "reading", "ready", "failed"]);
export const cardKindEnum = pgEnum("import_card_kind", ["nokey", "dup", "cut", "clean"]);

/** An uploaded exam paper PDF and what the AI found in it. */
export const imports = table("imports", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  kind: text("kind").notNull(),
  exam: text("exam").notNull(),
  year: text("year").notNull(),
  /** Where the PDF is kept in storage. */
  path: text("path").notNull(),
  /** The answer key, if it was uploaded on its own. */
  keyPath: text("key_path"),
  pages: integer("pages"),
  status: importStatusEnum("status").notNull().default("uploaded"),
  /** When the current read began, so a read that died can be restarted. */
  readStartedAt: timestamp({ withTimezone: true }),
  error: text("error"),
  bulkApproved: boolean("bulk_approved").notNull().default(false),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: now(),
});

export const importCards = table("import_cards", {
  importId: uuid("import_id").notNull().references(() => imports.id, { onDelete: "cascade" }),
  n: integer("n").notNull(),
  kind: cardKindEnum("kind").notNull(),
  subject: text("subject").notNull(),
  topic: text("topic").notNull(),
  text: text("text").notNull(),
  options: jsonb("options").$type<string[]>().notNull(),
  correct: smallint("correct").notNull(),
  why: text("why").notNull().default(""),
  /** The answer is only the AI's suggestion. */
  suggested: boolean("suggested").notNull().default(false),
  note: text("note"),
  page: integer("page"),
  /** "ok" or "no" once decided. */
  decision: text("decision"),
  questionId: text("question_id").references(() => questions.id, { onDelete: "set null" }),
}, (t) => [primaryKey({ columns: [t.importId, t.n] })]);
