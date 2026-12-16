/**
 * Tables from CurryAF's earlier exam-prep product (JKSSB). The English product doesn't use them,
 * but they stay in the database with their data, and in the migration set, so no migration ever
 * drops them by accident. Nothing in the app reads or writes them.
 */
import { sql } from "drizzle-orm";
import {
  boolean, customType, date, index, integer, jsonb, pgEnum, pgSequence, pgTable, primaryKey, real, smallint, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { user } from "./schema";

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });
const table = ((...args: Parameters<typeof pgTable>) => pgTable(...args).enableRLS()) as typeof pgTable;
const now = () => timestamp({ withTimezone: true }).notNull().defaultNow();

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
