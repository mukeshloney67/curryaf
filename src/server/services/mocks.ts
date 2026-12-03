/**
 * Mock tests: the list, access by plan, the exam hall (autosave, timer), marking and rank,
 * and the Sunday live mock with seat reservations.
 */
import { and, asc, desc, eq, gt, gte, inArray, isNotNull, isNull, lt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { attemptAnswers, attempts, mocks, mockSeats, questions } from "../db/schema";
import { fail, type Student } from "../http";
import { currentPlan, FREE_LIMITS, unlocks, type PlanInfo } from "../plans";
import { addDays, istDay, istDayStart, istWeekday } from "../time";
import { buildMockPaper, FULL_PATTERN } from "../content/mocks";
import { mockAura } from "./aura";
import { checkQuests, topicLabel } from "./progress";
import { answerText, KEYS, keyOf, loadQuestions, toPublic, type Key } from "./questions";
import { stillOpen } from "./content";

export const NEGATIVE = 0.25;
const GRACE_MS = 30_000;

type MockRow = typeof mocks.$inferSelect;
type AttemptRow = typeof attempts.$inferSelect;

/* ── The Sunday live mock ─────────────────────────────────────────── */

const LIVE_HOUR_IST = 11;

/** The next Sunday 11 AM IST, or today's if it hasn't finished yet. */
function nextSunday(now = new Date()) {
  const today = istDay(now);
  const wd = istWeekday(today);
  let day = addDays(today, (6 - wd + 7) % 7);
  const opens = new Date(istDayStart(day).getTime() + LIVE_HOUR_IST * 3600_000);
  if (opens.getTime() + 40 * 60_000 < now.getTime()) day = addDays(day, 7);
  return { day, opens: new Date(istDayStart(day).getTime() + LIVE_HOUR_IST * 3600_000) };
}

/** Makes sure this week's live mock exists, built fresh from the bank. */
export async function ensureLiveMock() {
  const { day, opens } = nextSunday();
  const id = `live-${day}`;
  const [have] = await db.select().from(mocks).where(eq(mocks.id, id));
  if (have) return have;
  const bank = await db.select({ id: questions.id, area: questions.area, topicKey: questions.topicKey }).from(questions).where(eq(questions.status, "live"));
  const paper = buildMockPaper({ id, title: `All-J&K live mock · ${day}`, exam: "Any", type: "full", pro: true, minutes: 40, sections: FULL_PATTERN }, bank, Date.parse(day) / 86400_000);
  if (!paper) return null;
  await db.insert(mocks).values({ ...paper, liveAt: opens, position: -1 }).onConflictDoNothing();
  const [row] = await db.select().from(mocks).where(eq(mocks.id, id));
  return row ?? null;
}

export async function liveMock(userId: string) {
  const m = await ensureLiveMock();
  if (!m || !m.liveAt) return null;
  const [seat] = await db.select().from(mockSeats).where(and(eq(mockSeats.mockId, m.id), eq(mockSeats.userId, userId)));
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(mockSeats).where(eq(mockSeats.mockId, m.id));
  const now = Date.now();
  const opens = m.liveAt.getTime();
  return {
    id: m.id, title: m.title, opensAt: m.liveAt.toISOString(), seats: n, reserved: !!seat,
    state: now < opens ? "upcoming" : now < opens + m.durationSec * 1000 ? "open" : "closed",
  };
}

export async function setSeat(s: Student, mockId: string, on: boolean) {
  const [m] = await db.select().from(mocks).where(eq(mocks.id, mockId));
  if (!m?.liveAt) fail(404, "That live mock doesn't exist.", "not_found");
  if (on) await db.insert(mockSeats).values({ mockId, userId: s.user.id }).onConflictDoNothing();
  else await db.delete(mockSeats).where(and(eq(mockSeats.mockId, mockId), eq(mockSeats.userId, s.user.id)));
  return liveMock(s.user.id);
}

/* ── The list ─────────────────────────────────────────────────────── */

/** Full mocks (not the live one) this student has started this month. The free plan allows one. */
async function fullMocksThisMonth(userId: string) {
  const monthStart = istDayStart(`${istDay().slice(0, 7)}-01`);
  const rows = await db.selectDistinct({ id: mocks.id }).from(attempts).innerJoin(mocks, eq(mocks.id, attempts.ref))
    .where(and(eq(attempts.userId, userId), eq(attempts.kind, "mock"), eq(mocks.type, "full"), isNull(mocks.liveAt), gte(attempts.startedAt, monthStart)));
  return new Set(rows.map((r) => r.id));
}

/** Whether this plan may sit this mock, and why not. Retaking the same full mock doesn't use up another. */
async function access(s: Student, m: MockRow, plan: PlanInfo, used?: Set<string>): Promise<{ ok: true } | { ok: false; reason: "pro" | "monthly" | "not_open" }> {
  if (m.liveAt) {
    const now = Date.now();
    if (now < m.liveAt.getTime() || now > m.liveAt.getTime() + m.durationSec * 1000) return { ok: false, reason: "not_open" };
    // The live mock is open to everyone with a seat, and to every paid plan.
    const [seat] = await db.select().from(mockSeats).where(and(eq(mockSeats.mockId, m.id), eq(mockSeats.userId, s.user.id)));
    return seat || plan.tier !== "free" ? { ok: true } : { ok: false, reason: "pro" };
  }
  if (m.pro && !unlocks(plan, m.exam)) return { ok: false, reason: "pro" };
  if (plan.tier === "free" && m.type === "full") {
    const taken = used ?? (await fullMocksThisMonth(s.user.id));
    if ([...taken].filter((id) => id !== m.id).length >= FREE_LIMITS.fullMocksPerMonth) return { ok: false, reason: "monthly" };
  }
  return { ok: true };
}

/**
 * Where a score places among everyone else's first finished sitting of this mock (ties share a place).
 * The student's own sittings are left out, so a retake shows where it would have placed, never "#2 of 1".
 */
async function rankFor(mockId: string, userId: string, score: number) {
  const [r] = await db.execute<{ better: number; total: number }>(sql`
    with firsts as (
      select distinct on (user_id) user_id, score from attempts
      where kind = 'mock' and ref = ${mockId} and finished_at is not null and user_id <> ${userId}
      order by user_id, finished_at asc
    )
    select count(*) filter (where score > ${score})::int as better, count(*)::int as total from firsts`).then((x) => x.rows);
  return { rank: (r?.better ?? 0) + 1, of: (r?.total ?? 0) + 1 };
}

/** The student's first and latest finished sittings of each mock. Ranks use the first; scores show the latest. */
async function sittingsOf(userId: string, mockIds?: string[]) {
  const done = await db.select().from(attempts)
    .where(and(eq(attempts.userId, userId), eq(attempts.kind, "mock"), sql`${attempts.finishedAt} is not null`, mockIds ? inArray(attempts.ref, mockIds.length ? mockIds : ["-"]) : undefined))
    .orderBy(asc(attempts.finishedAt));
  const first = new Map<string, AttemptRow>();
  const latest = new Map<string, AttemptRow>();
  for (const a of done) {
    if (!a.ref) continue;
    if (!first.has(a.ref)) first.set(a.ref, a);
    latest.set(a.ref, a);
  }
  return { first, latest };
}

export async function listMocks(s: Student) {
  await Promise.all([ensureLiveMock(), closeExpired(s.user.id)]);
  const [plan, list, used, { first, latest }, open] = await Promise.all([
    currentPlan(s.user.id),
    db.select().from(mocks).where(and(eq(mocks.published, true), isNull(mocks.liveAt))).orderBy(asc(mocks.position), asc(mocks.title)),
    fullMocksThisMonth(s.user.id),
    sittingsOf(s.user.id),
    db.select().from(attempts).where(and(eq(attempts.userId, s.user.id), eq(attempts.kind, "mock"), isNull(attempts.finishedAt))),
  ]);

  const rows = await Promise.all(list.map(async (m) => {
    const done = latest.get(m.id);
    const firstTry = first.get(m.id);
    const running = open.find((a) => a.ref === m.id);
    const can = await access(s, m, plan, used);
    const rank = firstTry ? await rankFor(m.id, s.user.id, firstTry.score ?? 0) : null;
    return {
      id: m.id, exam: m.exam, type: m.type, title: m.title, meta: m.meta, pro: m.pro,
      questions: m.questionIds.length, minutes: Math.round(m.durationSec / 60),
      state: running ? "open" : done ? "done" : can.ok ? "new" : can.reason === "pro" ? "pro" : "limit",
      /** May the student start (or restart) it now? */
      startable: !!running || can.ok,
      secondsLeft: running?.deadlineAt ? Math.max(0, Math.round((running.deadlineAt.getTime() - Date.now()) / 1000)) : null,
      result: done ? {
        attemptId: done.id, finishedAt: done.finishedAt!.toISOString(), score: done.score ?? 0, right: done.right, wrong: done.wrong, skipped: done.skipped, seconds: done.seconds ?? 0, sections: done.sections ?? [],
        /** The rank of the first sitting: retakes don't change it. */
        rank, retaken: done.id !== firstTry?.id,
      } : null,
    };
  }));
  return { plan, mocks: rows, live: await liveMock(s.user.id), freeFullPerMonth: FREE_LIMITS.fullMocksPerMonth, negative: NEGATIVE };
}

/* ── Past papers ──────────────────────────────────────────────────── */

const yearOf = (s: string) => s.match(/\b(19|20)\d{2}\b/)?.[0] ?? null;

/** Published past papers, newest year first. */
async function pastPapers(exam?: string) {
  const rows = await db.select().from(mocks)
    .where(and(eq(mocks.published, true), eq(mocks.type, "pyq"), exam ? eq(mocks.exam, exam) : undefined));
  return rows.map((m) => ({ ...m, year: yearOf(m.title) ?? yearOf(m.meta) }))
    .sort((a, b) => (b.year ?? "").localeCompare(a.year ?? "") || a.title.localeCompare(b.title));
}

/** The library page for one exam: its papers, its most-asked topics, and past-question counts by practice topic. */
export async function pyq(s: Student | null, exam: string) {
  if (s) await closeExpired(s.user.id);
  const [papers, plan, all] = await Promise.all([pastPapers(exam), s ? currentPlan(s.user.id) : Promise.resolve(null), pastPapers()]);
  const mine = s && papers.length
    ? await db.select().from(attempts)
        .where(and(eq(attempts.userId, s.user.id), eq(attempts.kind, "mock"), inArray(attempts.ref, papers.map((p) => p.id))))
        .orderBy(desc(attempts.startedAt))
    : [];
  const [repeated, byTopic, [count]] = await Promise.all([
    db.execute<{ key: string | null; topic: string; subject: string; n: number }>(sql`
      select topic_key as key, min(topic) as topic, min(subject) as subject, count(*)::int as n from questions
      where source = 'pyq' and status = 'live' and exam = ${exam}
      group by coalesce(topic_key, lower(topic)), topic_key order by n desc, 2 limit 5`),
    db.execute<{ key: string; n: number }>(sql`
      select topic_key as key, count(*)::int as n from questions
      where source = 'pyq' and status = 'live' and topic_key is not null
      group by 1 order by n desc`),
    db.select({ n: sql<number>`count(*)::int` }).from(questions).where(and(eq(questions.source, "pyq"), eq(questions.status, "live"), eq(questions.exam, exam))),
  ]);
  const now = Date.now();
  return {
    exam,
    /** Exams that have at least one published past paper. */
    exams: [...new Set(all.map((p) => p.exam))].sort(),
    questions: count?.n ?? 0,
    papers: papers.map((p) => {
      const done = mine.find((a) => a.ref === p.id && a.finishedAt);
      const open = mine.find((a) => a.ref === p.id && !a.finishedAt && a.deadlineAt && a.deadlineAt.getTime() > now);
      return {
        id: p.id, title: p.title, meta: p.meta, year: p.year, total: p.questionIds.length, minutes: Math.round(p.durationSec / 60),
        pro: p.pro, locked: p.pro && !(plan && unlocks(plan, p.exam)),
        /** The latest finished sitting's marks, out of `total`. */
        score: done ? done.score ?? 0 : null,
        open: !!open,
      };
    }),
    repeated: repeated.rows.map((r) => ({ name: r.key ? topicLabel(r.key) : r.topic, subject: r.subject, n: r.n })),
    byTopic: byTopic.rows,
  };
}

/** Answers show unless every paper holding the question is locked to this plan. */
function answerGate(papers: Awaited<ReturnType<typeof pastPapers>>, plan: PlanInfo | null) {
  const open = new Set<string>();
  const anywhere = new Set<string>();
  for (const p of papers) {
    const unlocked = !p.pro || (plan && unlocks(plan, p.exam));
    for (const id of p.questionIds) {
      anywhere.add(id);
      if (unlocked) open.add(id);
    }
  }
  return (id: string) => open.has(id) || !anywhere.has(id);
}

/** One past paper with its answers and explanations, for reading rather than sitting. */
export async function pyqPaper(s: Student | null, id: string) {
  const [m] = await db.select().from(mocks).where(and(eq(mocks.id, id), eq(mocks.type, "pyq"), eq(mocks.published, true)));
  if (!m) fail(404, "That paper doesn't exist.", "not_found");
  const plan = s ? await currentPlan(s.user.id) : null;
  if (m.pro && !(plan && unlocks(plan, m.exam))) {
    fail(402, s ? `This paper is in Pro and the ${m.exam} pack.` : "Sign in with Pro or the exam's pack to read this paper.", "plan_required");
  }
  if (s) {
    const [sitting] = await db.select({ id: attempts.id }).from(attempts)
      .where(and(eq(attempts.userId, s.user.id), eq(attempts.kind, "mock"), eq(attempts.ref, m.id), isNull(attempts.finishedAt), gt(attempts.deadlineAt, new Date())));
    if (sitting) fail(409, "You're sitting this paper right now. Submit it first, then read the answers.", "sitting_open");
  }
  const [qs, hidden] = await Promise.all([loadQuestions(m.questionIds), s ? stillOpen(s.user.id, m.questionIds) : Promise.resolve(new Set<string>())]);
  return {
    id: m.id, title: m.title, exam: m.exam,
    questions: qs.filter((q) => q.status === "live").map((q) => ({
      id: q.id, text: q.text, options: q.options,
      ...(hidden.has(q.id) ? { correct: null, why: null } : { correct: q.correct as number, why: q.why || null }),
    })),
  };
}

export const pyqSearchQuery = z.object({ q: z.string().trim().min(2).max(80) });

/** Every live past question whose wording matches all the words typed (each as a word start). */
export async function pyqSearch(s: Student | null, term: string) {
  const words = term.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(Boolean).slice(0, 8);
  if (!words.length) return { q: term, hits: [] };
  const query = words.map((w) => `${w}:*`).join(" & ");
  const match = sql`${questions.search} @@ to_tsquery('english', ${query})`;
  const rows = await db.select().from(questions)
    .where(and(eq(questions.source, "pyq"), eq(questions.status, "live"), match))
    .orderBy(sql`ts_rank(${questions.search}, to_tsquery('english', ${query})) desc`, desc(questions.year), asc(questions.id))
    .limit(20);
  if (!rows.length) return { q: term, hits: [] };
  const [papers, plan, hidden] = await Promise.all([
    pastPapers(), s ? currentPlan(s.user.id) : Promise.resolve(null), s ? stillOpen(s.user.id, rows.map((r) => r.id)) : Promise.resolve(new Set<string>()),
  ]);
  const canSee = answerGate(papers, plan);
  return {
    q: term,
    hits: rows.map((q) => {
      const locked = !canSee(q.id);
      const show = !locked && !hidden.has(q.id);
      return {
        id: q.id, text: q.text, exam: q.exam, year: q.year, locked,
        answer: show ? answerText(q) : null,
        why: show ? q.why || null : locked ? "This one is from a Pro paper." : "Answer shows once you've finished the test it's in.",
      };
    }),
  };
}

/* ── The exam hall ────────────────────────────────────────────────── */

async function hallView(a: AttemptRow, m: MockRow) {
  const qs = await loadQuestions(a.questionIds);
  const answers = await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, a.id));
  let from = 1;
  const sections = m.sections.map((sec) => {
    const out = { label: sec.label, from, count: sec.count };
    from += sec.count;
    return out;
  });
  return {
    attemptId: a.id, mockId: m.id, title: m.title, exam: m.exam, durationSec: m.durationSec,
    secondsLeft: Math.max(0, Math.round((a.deadlineAt!.getTime() - Date.now()) / 1000)),
    sections, negative: NEGATIVE,
    questions: qs.map(toPublic),
    answers: Object.fromEntries(answers.filter((r) => r.pick).map((r) => [r.idx + 1, r.pick as Key])),
    marked: Object.fromEntries(answers.filter((r) => r.marked).map((r) => [r.idx + 1, true])),
  };
}

export async function startMock(s: Student, mockId: string) {
  const [m] = await db.select().from(mocks).where(eq(mocks.id, mockId));
  if (!m) fail(404, "That mock doesn't exist.", "not_found");
  await closeExpired(s.user.id);
  // Carry on with an unfinished sitting: anything still open after closeExpired has time left (or is in its grace).
  const [open] = await db.select().from(attempts)
    .where(and(eq(attempts.userId, s.user.id), eq(attempts.kind, "mock"), eq(attempts.ref, m!.id), isNull(attempts.finishedAt)));
  if (open) return hallView(open, m!);
  if (!m!.published) fail(404, "That mock doesn't exist.", "not_found");
  const can = await access(s, m!, await currentPlan(s.user.id));
  if (!can.ok) {
    if (can.reason === "pro") fail(402, m!.liveAt ? "Reserve a seat before it opens, or go Pro." : `This mock is in Pro and the ${m!.exam} pack.`, "plan_required");
    if (can.reason === "monthly") fail(402, `The free plan includes ${FREE_LIMITS.fullMocksPerMonth} full mock a month. Pro opens them all.`, "plan_limit");
    fail(409, m!.liveAt && Date.now() < m!.liveAt.getTime() ? "This live mock hasn't opened yet." : "This live mock has closed.", "not_open");
  }
  const now = new Date();
  const [a] = await db.insert(attempts).values({
    userId: s.user.id, kind: "mock", ref: m!.id, questionIds: m!.questionIds, config: { title: m!.title },
    startedAt: now, deadlineAt: new Date(now.getTime() + m!.durationSec * 1000),
  }).returning();
  return hallView(a, m!);
}

async function ownMockAttempt(s: Student, id: string) {
  if (!z.uuid().safeParse(id).success) fail(404, "That sitting doesn't exist.", "not_found");
  const [a] = await db.select().from(attempts).where(and(eq(attempts.id, id), eq(attempts.userId, s.user.id), eq(attempts.kind, "mock")));
  if (!a) fail(404, "That sitting doesn't exist.", "not_found");
  const [m] = await db.select().from(mocks).where(eq(mocks.id, a!.ref!));
  if (!m) fail(404, "That mock was removed.", "not_found");
  return { a: a!, m: m! };
}

export const saveInput = z.object({
  n: z.number().int().min(1).max(200),
  pick: z.enum(["a", "b", "c", "d"]).nullable(),
  marked: z.boolean().optional(),
});

/** Saves one answer as the student picks it, so a dropped connection loses nothing. */
export async function saveAnswer(s: Student, attemptId: string, input: z.infer<typeof saveInput>) {
  const { a } = await ownMockAttempt(s, attemptId);
  if (a.finishedAt) fail(409, "This paper is already submitted.", "finished");
  if (Date.now() > a.deadlineAt!.getTime() + GRACE_MS) fail(409, "Time's up. The paper is closed.", "time_up");
  const idx = input.n - 1;
  if (idx >= a.questionIds.length) fail(400, "No such question on this paper.");
  await db.insert(attemptAnswers).values({ attemptId: a.id, idx, questionId: a.questionIds[idx], pick: input.pick, marked: input.marked ?? false, answeredAt: new Date() })
    .onConflictDoUpdate({
      target: [attemptAnswers.attemptId, attemptAnswers.idx],
      set: { pick: input.pick, answeredAt: new Date(), ...(input.marked === undefined ? {} : { marked: input.marked }) },
    });
  return { ok: true };
}

/**
 * Marks a sitting: +1 right, −0.25 wrong, 0 skipped. The first call claims the sitting, so two
 * submits at once (a double tap, or the clock running out mid-submit) can't mark it twice.
 * Only a mock's first sitting earns aura and counts in the question stats: the report shows every
 * answer, so a retake from memory would otherwise farm league points.
 */
async function markSitting(a: AttemptRow, m: MockRow) {
  const qs = await loadQuestions(a.questionIds);
  const byId = new Map(qs.map((q) => [q.id, q]));
  const now = new Date();
  const end = a.deadlineAt && now > a.deadlineAt ? a.deadlineAt : now;
  await db.transaction(async (tx) => {
    const [claimed] = await tx.update(attempts).set({ finishedAt: now })
      .where(and(eq(attempts.id, a.id), isNull(attempts.finishedAt))).returning({ id: attempts.id });
    if (!claimed) return;
    const [earlier] = await tx.select({ id: attempts.id }).from(attempts)
      .where(and(eq(attempts.userId, a.userId), eq(attempts.kind, "mock"), eq(attempts.ref, m.id), ne(attempts.id, a.id), isNotNull(attempts.finishedAt)))
      .limit(1);
    const retake = !!earlier;
    const answers = await tx.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, a.id));
    const sections = m.sections.map((sec) => ({ label: sec.label, right: 0, of: sec.count }));
    const bounds = m.sections.reduce<number[]>((acc, sec) => [...acc, (acc.at(-1) ?? 0) + sec.count], []);
    const rightIdx: number[] = [];
    const wrongIdx: number[] = [];
    const rightQs: string[] = [];
    const answeredQs: string[] = [];
    for (const r of answers) {
      const q = byId.get(r.questionId);
      if (!q || !r.pick) continue;
      answeredQs.push(q.id);
      if (r.pick === keyOf(q)) {
        rightIdx.push(r.idx);
        rightQs.push(q.id);
        const k = bounds.findIndex((b) => r.idx < b);
        if (k >= 0) sections[k].right++;
      } else wrongIdx.push(r.idx);
    }
    if (rightIdx.length) await tx.update(attemptAnswers).set({ correct: true }).where(and(eq(attemptAnswers.attemptId, a.id), inArray(attemptAnswers.idx, rightIdx)));
    if (wrongIdx.length) await tx.update(attemptAnswers).set({ correct: false }).where(and(eq(attemptAnswers.attemptId, a.id), inArray(attemptAnswers.idx, wrongIdx)));
    if (answeredQs.length && !retake) {
      await tx.update(questions).set({
        answered: sql`${questions.answered} + 1`,
        rightCount: rightQs.length ? sql`${questions.rightCount} + (case when ${questions.id} in ${rightQs} then 1 else 0 end)` : questions.rightCount,
      }).where(inArray(questions.id, answeredQs));
    }
    const right = rightIdx.length;
    const wrong = wrongIdx.length;
    const score = right - wrong * NEGATIVE;
    await tx.update(attempts).set({
      right, wrong, skipped: a.questionIds.length - right - wrong, score, sections,
      aura: retake ? 0 : mockAura(score), seconds: Math.round((end.getTime() - a.startedAt.getTime()) / 1000),
    }).where(eq(attempts.id, a.id));
  });
}

/** Sittings left open past the clock are marked as they stand, like papers collected at the bell. */
async function closeExpired(userId: string) {
  const stale = await db.select({ a: attempts, m: mocks }).from(attempts).innerJoin(mocks, eq(mocks.id, attempts.ref))
    .where(and(eq(attempts.userId, userId), eq(attempts.kind, "mock"), isNull(attempts.finishedAt), lt(attempts.deadlineAt, new Date(Date.now() - GRACE_MS))));
  for (const { a, m } of stale) await markSitting(a, m);
  if (stale.length) await checkQuests(userId);
}

export async function submitMock(s: Student, attemptId: string) {
  const { a, m } = await ownMockAttempt(s, attemptId);
  if (!a.finishedAt) {
    await markSitting(a, m);
    await checkQuests(s.user.id);
  }
  return report(s, a.id);
}

/** The report for a finished sitting: score, sections, rank, and every question with its answer. */
export async function report(s: Student, attemptId: string) {
  await closeExpired(s.user.id);
  const { a, m } = await ownMockAttempt(s, attemptId);
  if (!a.finishedAt) fail(409, "Submit the paper first.", "not_finished");
  const { first } = await sittingsOf(s.user.id, [m.id]);
  const qs = await loadQuestions(a.questionIds);
  const answers = await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, a.id));
  const byIdx = new Map(answers.map((r) => [r.idx, r]));
  const rank = await rankFor(m.id, s.user.id, a.score ?? 0);
  const timeUp = a.deadlineAt && a.finishedAt ? a.finishedAt >= a.deadlineAt : false;
  return {
    attemptId: a.id, mockId: m.id, title: m.title, timeUp,
    /** Ranks count first sittings. A retake shows where its score would have placed. */
    first: first.get(m.id)?.id === a.id,
    right: a.right, wrong: a.wrong, skipped: a.skipped, score: a.score ?? 0, seconds: a.seconds ?? 0,
    total: a.questionIds.length, sections: a.sections ?? [], rank, aura: a.aura, negative: NEGATIVE,
    rows: a.questionIds.map((id, i) => {
      const q = qs.find((x) => x.id === id);
      const r = byIdx.get(i);
      const pick = r?.pick as Key | null | undefined;
      return {
        n: i + 1, tag: q?.tag ?? "", q: q?.text ?? "(removed)",
        yours: pick ? q?.options[KEYS.indexOf(pick)] ?? pick : null,
        answer: q ? answerText(q) : "", why: q?.why ?? "",
        status: !pick ? "skip" : r?.correct ? "ok" : "bad",
      };
    }),
  };
}

