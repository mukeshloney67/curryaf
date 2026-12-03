/**
 * The quiz screen: daily drop, practice, speed round, fix my mistakes and saved questions.
 * Questions go out without answers. Each answer is checked here, and aura is counted here.
 */
import { and, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { attemptAnswers, attempts, bookmarks, questions } from "../db/schema";
import { fail, type Student } from "../http";
import { currentPlan, FREE_LIMITS } from "../plans";
import { addDays, istDay, istDayStart, longDay } from "../time";
import { AURA } from "./aura";
import { checkQuests } from "./progress";
import { settleWeakSpots } from "./weakspot";
import {
  answerText, dailyDrop, fiftyFor, fillQuestions, hintFor, KEYS, keyOf, loadQuestions, pickQuestions, resolveTopic, toPublic,
  type Key, type QuestionRow,
} from "./questions";

export const MODES = ["daily", "practice", "speed", "mistakes", "saved"] as const;
export type Mode = (typeof MODES)[number];

/** Seconds on the clock, for the timed modes. */
const LIMIT: Partial<Record<Mode, number>> = { daily: 600, speed: 60 };
/** Network slack: an answer sent just before the buzzer still counts. */
const GRACE_MS = 15_000;
const PRACTICE_MAX = 20;
const PRACTICE_MIN = 5;

export const startInput = z.object({
  mode: z.enum(MODES),
  topic: z.string().trim().max(120).optional(),
  set: z.enum(["jk", "static", "ca"]).optional(),
  ids: z.array(z.string().max(40)).max(60).optional(),
});

type Built = { questionIds: string[]; note?: string; ref?: string };

/* ── Building a set ───────────────────────────────────────────────── */

/** Current affairs: the newest questions the student hasn't seen, optionally on some words. */
async function caSet(s: Student, topic: string | undefined, max: number): Promise<Built> {
  const words = resolveTopic(topic).words;
  const matched = words.length ? await pickQuestions({ userId: s.user.id, area: ["ca"], words, limit: max, newest: true }) : [];
  if (matched.length >= PRACTICE_MIN) return { questionIds: matched.map((q) => q.id), ref: topic };
  const filler = await pickQuestions({ userId: s.user.id, area: ["ca"], exclude: matched.map((q) => q.id), limit: max - matched.length, newest: true });
  const all = [...matched, ...filler];
  const note = all.length < PRACTICE_MIN
    ? `The bank has ${all.length} current affairs ${all.length === 1 ? "question" : "questions"} so far.`
    : words.length && matched.length === 0 ? `Nothing on “${topic}” yet, so these are the newest current affairs questions.` : undefined;
  return { questionIds: all.map((q) => q.id), note, ref: topic };
}

async function topicSet(s: Student, topic: string | undefined, set: "jk" | "static" | "ca", max: number): Promise<Built> {
  if (set === "ca") return caSet(s, topic, max);
  const name = set === "static" ? "Static GK" : "J&K GK";
  const revision = !topic || /revision/i.test(topic);
  if (revision) {
    const rows = await fillQuestions(s.user.id, [set], [], max);
    return { questionIds: rows.map((q) => q.id), note: rows.length < max ? `The bank has ${rows.length} live ${name} questions so far.` : undefined, ref: topic };
  }
  const { keys, words } = resolveTopic(topic, set);
  const matched = keys.length || words.length ? await pickQuestions({ userId: s.user.id, area: [set], keys, words, limit: max }) : [];
  if (matched.length >= PRACTICE_MIN) return { questionIds: matched.map((q) => q.id), ref: topic };
  const want = Math.min(max, 10);
  const filler = await fillQuestions(s.user.id, [set], matched.map((q) => q.id), want - matched.length);
  const note = matched.length === 0
    ? `The bank has nothing on “${topic}” yet, so this is a mixed ${name} set.`
    : `The bank has only ${matched.length} on this topic so far, so the rest are mixed ${name}.`;
  return { questionIds: [...matched, ...filler].map((q) => q.id), note, ref: topic };
}

/** Questions the student got wrong and hasn't put right since, newest first. */
export async function mistakeIds(userId: string, opts: { since?: Date; topic?: string } = {}) {
  const rows = await db.execute<{ question_id: string; topic: string }>(sql`
    select m.question_id, q.topic from (
      select distinct on (aa.question_id) aa.question_id, aa.correct, aa.answered_at
      from ${attemptAnswers} aa join ${attempts} a on a.id = aa.attempt_id
      where a.user_id = ${userId} and aa.pick is not null and aa.correct is not null
      order by aa.question_id, aa.answered_at desc
    ) m join ${questions} q on q.id = m.question_id
    where m.correct = false
      ${opts.since ? sql`and m.answered_at >= ${opts.since}` : sql``}
      ${opts.topic ? sql`and q.topic = ${opts.topic}` : sql``}
    order by m.answered_at desc`);
  return rows.rows;
}

async function warmUp(userId: string, note: string): Promise<Built> {
  const rows = await fillQuestions(userId, ["jk"], [], 5);
  return { questionIds: rows.map((q) => q.id), note };
}

async function buildSet(s: Student, input: z.infer<typeof startInput>): Promise<Built> {
  const plan = await currentPlan(s.user.id);
  switch (input.mode) {
    case "daily": {
      const day = istDay();
      return { questionIds: await dailyDrop(day), ref: day };
    }
    case "practice":
    case "speed": {
      if (plan.tier === "free") {
        const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(attempts)
          .where(and(eq(attempts.userId, s.user.id), inArray(attempts.kind, ["practice", "speed"]), gte(attempts.startedAt, istDayStart(istDay()))));
        if ((n?.n ?? 0) >= FREE_LIMITS.practiceSetsPerDay) {
          fail(402, `That's today's ${FREE_LIMITS.practiceSetsPerDay} free practice sets. Pro makes practice unlimited, or come back tomorrow.`, "plan_limit");
        }
      }
      return topicSet(s, input.topic, input.set ?? "jk", input.mode === "speed" ? 60 : PRACTICE_MAX);
    }
    case "mistakes": {
      const since = plan.tier === "free" ? istDayStart(addDays(istDay(), -FREE_LIMITS.mistakesDays)) : undefined;
      const missed = await mistakeIds(s.user.id, { since, topic: input.topic });
      if (missed.length === 0) {
        const where = input.topic ? ` on “${input.topic}”` : "";
        return warmUp(s.user.id, `No mistakes${where} to fix right now, so here's a warm-up. Wrong answers land here.`);
      }
      const note = plan.tier === "free" ? `Get one right and it leaves your list. The free plan reaches back ${FREE_LIMITS.mistakesDays} days.` : "Get one right and it leaves your mistakes list.";
      return { questionIds: missed.slice(0, PRACTICE_MAX).map((m) => m.question_id), note, ref: input.topic };
    }
    case "saved": {
      const wanted = input.ids ?? [];
      const mine = wanted.length
        ? (await db.select({ id: bookmarks.questionId }).from(bookmarks).where(and(eq(bookmarks.userId, s.user.id), inArray(bookmarks.questionId, wanted)))).map((r) => r.id)
        : [];
      const ordered = wanted.filter((id) => mine.includes(id));
      if (ordered.length === 0) return warmUp(s.user.id, "Nothing saved to quiz on yet, so here's a warm-up.");
      return { questionIds: ordered };
    }
  }
}

/* ── Starting and resuming ────────────────────────────────────────── */

type AttemptRow = typeof attempts.$inferSelect;
type AnswerRow = typeof attemptAnswers.$inferSelect;

const deadlineFor = (mode: Mode, start: Date) => (LIMIT[mode] ? new Date(start.getTime() + LIMIT[mode]! * 1000) : null);

/** What the quiz screen needs: the questions, plus anything already answered (for a resume). */
async function view(a: AttemptRow) {
  const qs = await loadQuestions(a.questionIds);
  const answers = await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, a.id)).orderBy(attemptAnswers.idx);
  const byId = new Map(qs.map((q) => [q.id, q]));
  const limit = LIMIT[a.kind as Mode] ?? null;
  const left = a.deadlineAt ? Math.max(0, Math.round((a.deadlineAt.getTime() - Date.now()) / 1000)) : null;
  return {
    id: a.id,
    mode: a.kind as Mode,
    sub: a.kind === "daily" && a.ref ? longDay(a.ref) : null,
    topic: a.config.topic ?? null,
    set: a.config.set ?? null,
    note: a.notice,
    limit,
    secondsLeft: a.finishedAt ? 0 : left,
    finished: !!a.finishedAt,
    aura: a.aura,
    powers: a.powers,
    /** For the daily drop: how many people are in it right now. */
    live: a.kind === "daily" && !a.finishedAt ? await liveCount() : null,
    questions: qs.map(toPublic),
    answers: answers.map((r) => reveal(byId.get(r.questionId)!, r)),
  };
}

export type QuizView = Awaited<ReturnType<typeof view>>;

function reveal(q: QuestionRow, r: Pick<AnswerRow, "idx" | "pick" | "correct">) {
  const outcome = r.pick === null ? "skip" : r.correct ? "ok" : "bad";
  return { idx: r.idx, pick: (r.pick ?? "skip") as Key | "skip", correct: keyOf(q), why: q.why, outcome, aura: AURA[outcome === "ok" ? "right" : outcome === "bad" ? "wrong" : "skip"] };
}

/** Closes attempts left hanging: past their clock, or untouched for six hours. Their aura already counts. */
export async function settleStale(userId: string) {
  // Weak spot mocks are marked by their own rules (their answers are graded at the end).
  await settleWeakSpots(userId);
  const open = await db.select().from(attempts)
    .where(and(eq(attempts.userId, userId), isNull(attempts.finishedAt), inArray(attempts.kind, [...MODES])));
  const now = Date.now();
  for (const a of open) {
    const expired = a.deadlineAt ? now > a.deadlineAt.getTime() + GRACE_MS : now - a.startedAt.getTime() > 6 * 3600_000;
    if (expired) await finish(a, a.deadlineAt ?? new Date());
  }
}

export async function startQuiz(s: Student, input: z.infer<typeof startInput>) {
  await settleStale(s.user.id);
  if (input.mode === "daily") {
    const day = istDay();
    const [existing] = await db.select().from(attempts).where(and(eq(attempts.userId, s.user.id), eq(attempts.kind, "daily"), eq(attempts.ref, day)));
    if (existing) return view(existing);
  }
  const built = await buildSet(s, input);
  if (built.questionIds.length === 0) fail(404, "There are no questions for this yet. Try another topic.", "empty");
  const now = new Date();
  const [row] = await db.insert(attempts).values({
    userId: s.user.id, kind: input.mode, ref: built.ref ?? null, questionIds: built.questionIds, notice: built.note ?? null,
    config: { topic: input.topic, set: input.set }, startedAt: now, deadlineAt: deadlineFor(input.mode, now),
  }).onConflictDoNothing().returning();
  if (row) return view(row);
  // Opened the daily drop twice at once: return the one that won.
  const [daily] = await db.select().from(attempts).where(and(eq(attempts.userId, s.user.id), eq(attempts.kind, "daily"), eq(attempts.ref, built.ref!)));
  return view(daily);
}

async function own(s: Student, id: string) {
  if (!z.uuid().safeParse(id).success) fail(404, "That quiz doesn't exist.", "not_found");
  const [a] = await db.select().from(attempts).where(and(eq(attempts.id, id), eq(attempts.userId, s.user.id)));
  if (!a || !MODES.includes(a.kind as Mode)) fail(404, "That quiz doesn't exist.", "not_found");
  return a!;
}

export async function getQuiz(s: Student, id: string) {
  const a = await own(s, id);
  if (!a.finishedAt && a.deadlineAt && Date.now() > a.deadlineAt.getTime() + GRACE_MS) {
    await finish(a, a.deadlineAt);
    return view((await own(s, id)));
  }
  return view(a);
}

/* ── Answering ────────────────────────────────────────────────────── */

export const answerInput = z.object({ idx: z.number().int().min(0).max(59), pick: z.enum(["a", "b", "c", "d", "skip"]) });

export async function answer(s: Student, id: string, input: z.infer<typeof answerInput>) {
  const a = await own(s, id);
  if (a.finishedAt) fail(409, "This quiz is already over.", "finished");
  if (a.deadlineAt && Date.now() > a.deadlineAt.getTime() + GRACE_MS) {
    await finish(a, a.deadlineAt);
    fail(409, "Time's up. That one didn't count.", "time_up");
  }
  if (input.idx >= a.questionIds.length) fail(400, "No such question in this quiz.");
  const [q] = await loadQuestions([a.questionIds[input.idx]]);
  if (!q) fail(410, "That question was removed from the bank.", "gone");
  if (input.pick !== "skip" && KEYS.indexOf(input.pick) >= q.options.length) fail(400, "That option doesn't exist.");
  const pick = input.pick === "skip" ? null : input.pick;
  const correct = pick === null ? null : pick === keyOf(q);
  const gain = pick === null ? AURA.skip : correct ? AURA.right : AURA.wrong;

  const done = await db.transaction(async (tx) => {
    const ins = await tx.insert(attemptAnswers).values({
      attemptId: a.id, idx: input.idx, questionId: q.id, pick, correct,
      usedFifty: a.powers.fifty === input.idx, usedHint: a.powers.hint === input.idx,
    }).onConflictDoNothing().returning({ idx: attemptAnswers.idx });
    if (ins.length === 0) fail(409, "You already answered that one.", "answered");
    await tx.update(attempts).set({
      right: sql`${attempts.right} + ${correct === true ? 1 : 0}`,
      wrong: sql`${attempts.wrong} + ${correct === false ? 1 : 0}`,
      skipped: sql`${attempts.skipped} + ${pick === null ? 1 : 0}`,
      aura: sql`${attempts.aura} + ${gain}`,
    }).where(eq(attempts.id, a.id));
    if (pick !== null) {
      await tx.update(questions).set({ answered: sql`${questions.answered} + 1`, rightCount: sql`${questions.rightCount} + ${correct ? 1 : 0}` })
        .where(eq(questions.id, q.id));
    }
    const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(attemptAnswers).where(eq(attemptAnswers.attemptId, a.id));
    return n >= a.questionIds.length;
  });

  const [after] = await db.select().from(attempts).where(eq(attempts.id, a.id));
  if (done) await finish(after, new Date());
  return { ...reveal(q, { idx: input.idx, pick, correct }), total: after.aura, finished: done };
}

export const powerInput = z.object({ idx: z.number().int().min(0).max(59), kind: z.enum(["fifty", "hint"]) });

/** 50/50 or "ask chinu": once each per quiz, only on the question being answered. */
export async function power(s: Student, id: string, input: z.infer<typeof powerInput>) {
  const a = await own(s, id);
  if (a.finishedAt) fail(409, "This quiz is already over.", "finished");
  if (a.powers[input.kind] !== undefined && a.powers[input.kind] !== input.idx) fail(409, "Already used in this quiz.", "used");
  const [answered] = await db.select().from(attemptAnswers).where(and(eq(attemptAnswers.attemptId, a.id), eq(attemptAnswers.idx, input.idx)));
  if (answered) fail(409, "You already answered that one.", "answered");
  const [q] = await loadQuestions([a.questionIds[input.idx] ?? ""]);
  if (!q) fail(400, "No such question in this quiz.");
  await db.update(attempts).set({ powers: { ...a.powers, [input.kind]: input.idx } }).where(eq(attempts.id, a.id));
  return input.kind === "fifty" ? { hide: fiftyFor(q) } : { hint: hintFor(q) };
}

/* ── Finishing ────────────────────────────────────────────────────── */

/** Marks the quiz over. Questions never reached count as skipped (no aura lost for them). */
async function finish(a: AttemptRow, at: Date) {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(attemptAnswers).where(eq(attemptAnswers.attemptId, a.id));
  const unreached = Math.max(0, a.questionIds.length - n);
  const end = a.deadlineAt && at > a.deadlineAt ? a.deadlineAt : at;
  const seconds = Math.max(0, Math.round((end.getTime() - a.startedAt.getTime()) / 1000));
  const updated = await db.update(attempts).set({ finishedAt: at, skipped: sql`${attempts.skipped} + ${unreached}`, seconds })
    .where(and(eq(attempts.id, a.id), isNull(attempts.finishedAt))).returning();
  if (updated.length) await checkQuests(a.userId);
}

/** Called by the quiz screen when the clock runs out or the student stops early. */
export async function stop(s: Student, id: string) {
  const a = await own(s, id);
  if (!a.finishedAt) await finish(a, new Date());
  const [after] = await db.select().from(attempts).where(eq(attempts.id, a.id));
  return { right: after.right, wrong: after.wrong, skipped: after.skipped, aura: after.aura, seconds: after.seconds };
}

/* ── Results ──────────────────────────────────────────────────────── */

export type ReviewRow = { tag: string; q: string; yours: string; status: "ok" | "bad" | "skip"; answer?: string; why?: string; topic: string; area: string; topicKey: string | null };

/** One row per question of a finished attempt, with the answer and why for anything missed. */
export async function reviewRows(a: AttemptRow): Promise<ReviewRow[]> {
  const qs = await loadQuestions(a.questionIds);
  const answers = await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, a.id));
  const byIdx = new Map(answers.map((r) => [r.idx, r]));
  return a.questionIds.flatMap((id, i) => {
    const q = qs.find((x) => x.id === id);
    if (!q) return [];
    const r = byIdx.get(i);
    const status: ReviewRow["status"] = !r || r.pick === null ? "skip" : r.correct ? "ok" : "bad";
    return [{
      tag: q.tag, q: q.text, topic: q.topic, area: q.area, topicKey: q.topicKey,
      yours: !r || r.pick === null ? "skipped" : q.options[KEYS.indexOf(r.pick as Key)] ?? r.pick,
      status, ...(status === "ok" ? {} : { answer: answerText(q), why: q.why }),
    }];
  });
}

/** Today's (or the latest) finished daily drop, for the results page. */
export async function latestDaily(s: Student) {
  await settleStale(s.user.id);
  const [a] = await db.select().from(attempts)
    .where(and(eq(attempts.userId, s.user.id), eq(attempts.kind, "daily"), sql`${attempts.finishedAt} is not null`))
    .orderBy(desc(attempts.startedAt)).limit(1);
  if (!a) return null;
  return { id: a.id, day: a.ref!, right: a.right, wrong: a.wrong, skipped: a.skipped, aura: a.aura, seconds: a.seconds ?? 0, rows: await reviewRows(a) };
}

/** How many people are in today's drop right now (started in the last 15 minutes, not finished). */
export async function liveCount() {
  const [r] = await db.select({ n: sql<number>`count(distinct ${attempts.userId})::int` }).from(attempts)
    .where(and(eq(attempts.kind, "daily"), eq(attempts.ref, istDay()), isNull(attempts.finishedAt), gte(attempts.startedAt, new Date(Date.now() - 15 * 60_000))));
  return r?.n ?? 0;
}

