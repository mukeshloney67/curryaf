/** Saved questions, notes marked learned, current affairs, question reports and the contact form. */
import { and, asc, desc, eq, gte, inArray, isNull, lt, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { attemptAnswers, attempts, bookmarks, caOneLiners, contactMessages, currentAffairs, notesLearned, questionReports, questions, user } from "../db/schema";
import { fail, type Student, type Viewer } from "../http";
import { currentPlan } from "../plans";
import { addDays, istDay } from "../time";
import { answerText } from "./questions";

/* ── Saved questions ──────────────────────────────────────────────── */

const SUBJECT_AREAS = ["jk", "static", "ca", "reasoning", "english"] as const;
const subjectOf = (area: string) => SUBJECT_AREAS.find((a) => a === area) ?? "jk";

function savedWhen(at: Date) {
  const days = Math.floor((Date.now() - at.getTime()) / 86400_000);
  if (days <= 0) return "saved today";
  if (days === 1) return "saved yesterday";
  if (days < 7) return `saved ${days} days ago`;
  if (days < 14) return "saved last week";
  return `saved ${Math.floor(days / 7)} weeks ago`;
}

/**
 * Questions in a quiz or paper the student hasn't finished yet: their answers stay hidden.
 * Quizzes reveal each answer once it's given, so only the unanswered ones are hidden there.
 * Mocks and end-reveal weak spot runs reveal nothing until they're submitted, so all of theirs stay hidden.
 */
/** After an attempt's clock, plus this grace for answers in flight, nothing more can be saved to it. */
const GRACE_MS = 30_000;

export async function stillOpen(userId: string, ids: string[]) {
  if (!ids.length) return new Set<string>();
  const now = Date.now();
  // An attempt past its clock can't take answers any more, so its answers can show.
  const open = (await db.select({ id: attempts.id, kind: attempts.kind, config: attempts.config, qs: attempts.questionIds, deadline: attempts.deadlineAt }).from(attempts)
    .where(and(eq(attempts.userId, userId), isNull(attempts.finishedAt))))
    .filter((o) => !o.deadline || now <= o.deadline.getTime() + GRACE_MS);
  const answered = open.length
    ? await db.select({ attemptId: attemptAnswers.attemptId, questionId: attemptAnswers.questionId }).from(attemptAnswers)
        .where(inArray(attemptAnswers.attemptId, open.map((o) => o.id)))
    : [];
  const done = new Set(answered.map((r) => `${r.attemptId}:${r.questionId}`));
  const wanted = new Set(ids);
  const hidden = new Set<string>();
  for (const o of open) {
    const sealed = o.kind === "mock" || (o.kind === "weakspot" && o.config?.reveal !== "each");
    for (const q of o.qs) {
      if (wanted.has(q) && (sealed || !done.has(`${o.id}:${q}`))) hidden.add(q);
    }
  }
  return hidden;
}

export async function listBookmarks(s: Student) {
  const rows = await db.select({ q: questions, at: bookmarks.createdAt }).from(bookmarks)
    .innerJoin(questions, eq(questions.id, bookmarks.questionId))
    .where(eq(bookmarks.userId, s.user.id)).orderBy(desc(bookmarks.createdAt));
  const hidden = await stillOpen(s.user.id, rows.map((r) => r.q.id));
  return rows.map(({ q, at }) => ({
    id: q.id, subject: subjectOf(q.area), q: q.text, when: savedWhen(at),
    ...(hidden.has(q.id) ? { a: null, why: "Answer shows once you've answered it." } : { a: answerText(q), why: q.why }),
  }));
}

export async function bookmarkIds(s: Student) {
  return (await db.select({ id: bookmarks.questionId }).from(bookmarks).where(eq(bookmarks.userId, s.user.id))).map((r) => r.id);
}

export async function setBookmark(s: Student, questionId: string, on: boolean) {
  if (on) {
    const [q] = await db.select({ id: questions.id }).from(questions).where(eq(questions.id, questionId));
    if (!q) fail(404, "That question doesn't exist.", "not_found");
    await db.insert(bookmarks).values({ userId: s.user.id, questionId }).onConflictDoNothing();
  } else {
    await db.delete(bookmarks).where(and(eq(bookmarks.userId, s.user.id), eq(bookmarks.questionId, questionId)));
  }
  return { saved: on };
}

/* ── Notes marked learned ────────────────────────────────────────── */

export const hrefSchema = z.string().max(200).regex(/^\/(jk-gk|static-gk)\/[a-z0-9-]+\/[a-z0-9-]+$/, "Not a notes page.");

export async function learnedHrefs(s: Viewer) {
  return (await db.select({ href: notesLearned.href }).from(notesLearned).where(eq(notesLearned.userId, s.user.id))).map((r) => r.href);
}

export async function setLearned(s: Viewer, href: string, on: boolean) {
  if (on) await db.insert(notesLearned).values({ userId: s.user.id, href }).onConflictDoNothing();
  else await db.delete(notesLearned).where(and(eq(notesLearned.userId, s.user.id), eq(notesLearned.href, href)));
  return { learned: on };
}

/* ── Current affairs ──────────────────────────────────────────────── */

/** One day's stories and one-liners, plus the last week's days that have anything. */
export async function currentAffairsFor(day: string | undefined) {
  const today = istDay();
  const from = addDays(today, -6);
  const filled = await db.selectDistinct({ day: currentAffairs.day }).from(currentAffairs)
    .where(and(gte(currentAffairs.day, from), lte(currentAffairs.day, today)));
  const want = day && day >= from && day <= today ? day : today;
  const [stories, lines, [caCount]] = await Promise.all([
    db.select().from(currentAffairs).where(eq(currentAffairs.day, want)).orderBy(asc(currentAffairs.position), asc(currentAffairs.createdAt)),
    db.select().from(caOneLiners).where(eq(caOneLiners.day, want)).orderBy(asc(caOneLiners.position)),
    db.select({ n: sql<number>`count(*)::int` }).from(questions).where(and(eq(questions.area, "ca"), eq(questions.status, "live"))),
  ]);
  return {
    today, day: want,
    days: Array.from({ length: 7 }, (_, i) => {
      const d = addDays(from, i);
      return { day: d, filled: filled.some((f) => f.day === d) };
    }),
    stories: stories.map((s) => ({ id: s.id, cat: s.category, headline: s.headline, summary: s.summary, angle: s.angle })),
    oneLiners: lines.map((l) => l.text),
    quizQuestions: caCount?.n ?? 0,
  };
}

/** A month's stories and one-liners, day by day, for the printable PDF. Pro only. */
export async function caMonth(s: Student, asked: string | undefined) {
  const plan = await currentPlan(s.user.id);
  if (plan.tier !== "pro") fail(402, "The monthly current affairs PDF comes with Pro.", "plan_required");
  const today = istDay();
  const current = today.slice(0, 7);
  const month = asked && asked <= current ? asked : current;
  const from = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  const [stories, lines, filled] = await Promise.all([
    db.select().from(currentAffairs).where(and(gte(currentAffairs.day, from), lt(currentAffairs.day, next)))
      .orderBy(asc(currentAffairs.day), asc(currentAffairs.position), asc(currentAffairs.createdAt)),
    db.select().from(caOneLiners).where(and(gte(caOneLiners.day, from), lt(caOneLiners.day, next)))
      .orderBy(asc(caOneLiners.day), asc(caOneLiners.position)),
    db.execute<{ month: string }>(sql`select distinct to_char(day, 'YYYY-MM') as month from current_affairs where day <= ${today} order by 1 desc limit 12`),
  ]);
  const days = [...new Set([...stories.map((r) => r.day), ...lines.map((r) => r.day)])].filter((d) => d <= today).sort();
  return {
    month,
    /** Months that have anything, newest first, for the month picker. */
    months: [...new Set([current, ...filled.rows.map((r) => r.month)])].sort().reverse(),
    days: days.map((day) => ({
      day,
      stories: stories.filter((r) => r.day === day).map((r) => ({ id: r.id, cat: r.category, headline: r.headline, summary: r.summary, angle: r.angle })),
      oneLiners: lines.filter((r) => r.day === day).map((r) => r.text),
    })),
  };
}

/* ── Reports and contact ──────────────────────────────────────────── */

export const reportInput = z.object({
  questionId: z.string().min(1).max(40),
  reason: z.string().trim().min(3).max(500).default("Something's off with this question."),
});

/** Reports from this many different students take a question out of new sets until an admin decides. */
export const HIDE_AFTER_REPORTS = 2;

export async function report(s: Viewer, input: z.infer<typeof reportInput>) {
  const [q] = await db.select({ id: questions.id, status: questions.status }).from(questions).where(eq(questions.id, input.questionId));
  if (!q || q.status === "removed") fail(404, "That question doesn't exist.", "not_found");
  await db.insert(questionReports).values({ questionId: q!.id, userId: s.user.id, reason: input.reason }).onConflictDoNothing();
  const [{ n }] = await db.select({ n: sql<number>`count(distinct ${questionReports.userId})::int` }).from(questionReports)
    .where(and(eq(questionReports.questionId, q!.id), isNull(questionReports.resolvedAt)));
  if (n >= HIDE_AFTER_REPORTS && q!.status === "live") {
    await db.update(questions).set({ status: "review", flag: "STUDENT REPORTS", updatedAt: new Date() }).where(eq(questions.id, q!.id));
  }
  return { reported: true };
}

/** Takes back the student's own open report. */
export async function unreport(s: Viewer, questionId: string) {
  await db.delete(questionReports).where(and(eq(questionReports.questionId, questionId), eq(questionReports.userId, s.user.id), isNull(questionReports.resolvedAt)));
  return { reported: false };
}

export async function reportedIds(s: Viewer) {
  return (await db.select({ id: questionReports.questionId }).from(questionReports)
    .where(and(eq(questionReports.userId, s.user.id), isNull(questionReports.resolvedAt)))).map((r) => r.id);
}

export const contactInput = z.object({
  name: z.string().trim().min(1).max(80),
  contact: z.string().trim().min(5, "Leave an email or phone number so we can reply.").max(120),
  topic: z.string().trim().min(1).max(60),
  message: z.string().trim().min(10, "Tell us a bit more (10 characters at least).").max(4000),
});

export async function contact(v: Viewer | null, input: z.infer<typeof contactInput>) {
  await db.insert(contactMessages).values({ ...input, userId: v?.user.id ?? null });
  return { sent: true };
}

/** Public numbers for the landing and sign-up pages. */
export async function publicCounts() {
  const [students] = await db.select({ n: sql<number>`count(*)::int` }).from(user);
  const [active] = await db.select({ n: sql<number>`count(distinct ${attempts.userId})::int` }).from(attempts)
    .where(gte(attempts.startedAt, new Date(Date.now() - 24 * 3600_000)));
  return { students: students?.n ?? 0, activeToday: active?.n ?? 0 };
}
