/**
 * Weak spot mocks: the student names a topic and gets a timed mock on it. Part comes from the
 * bank and part is written fresh by the AI, in the mix the admin sets. AI mocks have a daily
 * limit per plan and stop at the monthly budget; bank-only mocks are unlimited.
 */
import { and, desc, eq, inArray, isNull, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { attemptAnswers, attempts } from "../db/schema";
import { aiReady, aiSettings, capReached } from "../ai";
import { bump, counted, fail, type Student } from "../http";
import { currentPlan } from "../plans";
import { istDay } from "../time";
import type { Area } from "../content/classify";
import { mockAura } from "./aura";
import { checkQuests, stats, topicLabel } from "./progress";
import { answerText, fillQuestions, KEYS, keyOf, loadQuestions, pickQuestions, resolveTopic, toPublic, type Key, type QuestionRow } from "./questions";
import { makeQuestions } from "./writer";

export const NEGATIVE = 0.25;
const GRACE_MS = 30_000;
/** A cooked mock nobody started within a day is thrown away. */
const WAIT_LIMIT_MS = 24 * 3600_000;

/** Under 10 questions: 5 minutes. Every 10 more adds 5, up to 30 minutes for 50 to 60. */
export const minutesFor = (n: number) => (n >= 50 ? 30 : (Math.floor(n / 10) + 1) * 5);

export const weakInput = z.object({
  topic: z.string().trim().min(2, "Name a topic first.").max(120),
  subject: z.enum(["jk", "static", "ca", "auto"]),
  n: z.number().int().min(5).max(60),
  heat: z.enum(["warm", "exam", "brutal"]),
  neg: z.boolean(),
  reveal: z.enum(["end", "each"]),
});

type AttemptRow = typeof attempts.$inferSelect;

/**
 * A cooked mock waits, with no deadline, until the student starts the clock. Once the clock and the
 * grace for answers in flight have run out, nothing more can be saved.
 */
const expired = (a: AttemptRow) => !!a.deadlineAt && Date.now() > a.deadlineAt.getTime() + GRACE_MS;
const secondsLeft = (a: AttemptRow) => (a.deadlineAt ? Math.max(0, Math.round((a.deadlineAt.getTime() - Date.now()) / 1000)) : null);

/** Marks a mock once. A second call (double submit, or the sweep) finds it marked and does nothing. */
async function mark(a: AttemptRow, at: Date) {
  const qs = await loadQuestions(a.questionIds);
  const byId = new Map(qs.map((q) => [q.id, q]));
  const late = a.deadlineAt!.getTime() + GRACE_MS;
  const marked = await db.transaction(async (tx) => {
    // Claim it first: a second marker waits on this row, then finds it finished.
    const [claimed] = await tx.update(attempts).set({ finishedAt: at })
      .where(and(eq(attempts.id, a.id), isNull(attempts.finishedAt))).returning({ id: attempts.id });
    if (!claimed) return false;
    const answers = await tx.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, a.id));
    const right: number[] = [];
    const wrong: number[] = [];
    for (const r of answers) {
      const q = byId.get(r.questionId);
      if (!q || !r.pick || r.answeredAt.getTime() > late) continue;
      (r.pick === keyOf(q) ? right : wrong).push(r.idx);
    }
    if (right.length) await tx.update(attemptAnswers).set({ correct: true }).where(and(eq(attemptAnswers.attemptId, a.id), inArray(attemptAnswers.idx, right)));
    if (wrong.length) await tx.update(attemptAnswers).set({ correct: false }).where(and(eq(attemptAnswers.attemptId, a.id), inArray(attemptAnswers.idx, wrong)));
    const score = right.length - (a.config.neg ? wrong.length * NEGATIVE : 0);
    const end = at > a.deadlineAt! ? a.deadlineAt! : at;
    await tx.update(attempts).set({
      right: right.length, wrong: wrong.length, skipped: a.questionIds.length - right.length - wrong.length, score, aura: mockAura(score),
      seconds: Math.max(0, Math.round((end.getTime() - a.startedAt.getTime()) / 1000)),
    }).where(eq(attempts.id, a.id));
    return true;
  });
  if (marked) await checkQuests(a.userId);
}

/** Marks mocks left running past their clock (so the work still counts) and drops cooked ones never started. */
export async function settleWeakSpots(userId: string) {
  const open = await db.select().from(attempts).where(and(eq(attempts.userId, userId), eq(attempts.kind, "weakspot"), isNull(attempts.finishedAt)));
  for (const a of open) {
    if (expired(a)) await mark(a, a.deadlineAt!);
    else if (!a.deadlineAt && Date.now() - a.startedAt.getTime() > WAIT_LIMIT_MS) {
      await db.delete(attempts).where(and(eq(attempts.id, a.id), isNull(attempts.deadlineAt), isNull(attempts.finishedAt)));
    }
  }
}

/** Today's count of AI mocks for one student. Claimed before the AI runs, handed back if it writes nothing. */
const aiDayKey = (userId: string) => `ai-mocks:${userId}:${istDay()}`;

/** AI mocks this student has had today, and how many their plan allows. */
async function aiAllowance(s: Student) {
  const [cfg, plan, used] = await Promise.all([aiSettings(), currentPlan(s.user.id), counted(aiDayKey(s.user.id))]);
  const perDay = plan.tier === "free" ? cfg.free : cfg.pro;
  const on = aiReady() && cfg.mix < 100 && !(await capReached(cfg));
  return { cfg, plan, perDay, used, left: on ? Math.max(0, perDay - used) : 0, on };
}

/** The builder page: limits, the student's weakest topics, and recent weak spot mocks. */
export async function builder(s: Student) {
  await settleWeakSpots(s.user.id);
  const [allow, st, recent, [open]] = await Promise.all([
    aiAllowance(s), stats(s),
    db.select().from(attempts).where(and(eq(attempts.userId, s.user.id), eq(attempts.kind, "weakspot"), sql`${attempts.finishedAt} is not null`))
      .orderBy(desc(attempts.finishedAt)).limit(5),
    db.select().from(attempts).where(and(eq(attempts.userId, s.user.id), eq(attempts.kind, "weakspot"), isNull(attempts.finishedAt)))
      .orderBy(desc(attempts.startedAt)).limit(1),
  ]);
  const weak = st.topics.filter((t) => t.attempted >= 5 && t.key).sort((a, b) => a.accuracy - b.accuracy).slice(0, 4)
    .map((t) => ({ label: topicLabel(t.key!), acc: t.accuracy, subject: t.key!.startsWith("static") ? "static" : "jk" }));
  return {
    ai: { on: allow.on, perDay: allow.perDay, freePerDay: allow.cfg.free, proPerDay: allow.cfg.pro, left: allow.left, maxQs: allow.cfg.maxQs, tier: allow.plan.tier },
    weakSpots: weak,
    recent: recent.map((a) => ({
      id: a.id, topic: a.ref ?? "", n: a.questionIds.length, heat: a.config.heat ?? "exam", subject: a.config.subject ?? "auto",
      right: a.right, score: a.score ?? a.right, finishedAt: a.finishedAt!.toISOString(),
    })),
    /** The mock still on the go (or cooked and waiting for the clock), to carry on with. */
    open: open ? { id: open.id, topic: open.ref ?? "", n: open.questionIds.length, begun: !!open.deadlineAt, secondsLeft: secondsLeft(open) } : null,
  };
}

const areasFor = (subject: z.infer<typeof weakInput>["subject"], keys: string[]): Area[] => {
  if (subject === "jk" || subject === "static" || subject === "ca") return [subject];
  const fromKeys = [...new Set(keys.map((k) => k.split(":")[0] as Area))];
  return fromKeys.length ? fromKeys : ["jk", "static", "ca"];
};

/** Cooks the mock: on-topic bank questions, fresh AI ones, then nearby filler if both run short. */
export async function startWeakSpot(s: Student, input: z.infer<typeof weakInput>) {
  await settleWeakSpots(s.user.id);
  const allow = await aiAllowance(s);
  const n = Math.min(input.n, allow.cfg.maxQs, 60);
  const resolved = resolveTopic(input.topic, input.subject === "jk" || input.subject === "static" ? input.subject : undefined);
  const area = areasFor(input.subject, resolved.keys);

  const onTopic = resolved.keys.length || resolved.words.length
    ? await pickQuestions({ userId: s.user.id, area, keys: resolved.keys, words: resolved.words, limit: n })
    : [];
  let aiWanted = allow.left > 0 ? n - Math.min(Math.round((n * allow.cfg.mix) / 100), onTopic.length) : 0;
  // Take today's slot before the (slow) AI call, so several mocks cooked at once can't all use the last one.
  const dayKey = aiDayKey(s.user.id);
  let outOfAI = allow.on && allow.left === 0 && allow.cfg.mix < 100;
  if (aiWanted > 0 && (await bump(dayKey)) > allow.perDay) {
    await bump(dayKey, -1);
    aiWanted = 0;
    outOfAI = true;
  }
  const fromBank = onTopic.slice(0, n - aiWanted);

  let made: QuestionRow[] = [];
  let aiNote: string | null = null;
  if (aiWanted > 0) {
    try {
      const r = await makeQuestions({
        topic: input.topic, area: area[0], keys: resolved.keys, words: resolved.words, n: aiWanted, heat: input.heat,
        settings: allow.cfg, userId: s.user.id, origin: `weakspot:${s.user.id.slice(0, 8)}`,
      });
      made = r.usable.slice(0, aiWanted);
      if (made.length < aiWanted) aiNote = "Some fresh questions didn't pass the answer check, so they were left out.";
    } catch {
      aiNote = "The AI couldn't write fresh questions just now.";
    }
    // Nothing usable came back, so this mock doesn't use up one of today's AI mocks.
    if (!made.length) await bump(dayKey, -1);
  }

  // Top up from the rest of the on-topic bank, then from nearby topics.
  const chosen = [...fromBank, ...made];
  const more = onTopic.filter((q) => !chosen.some((c) => c.id === q.id)).slice(0, n - chosen.length);
  chosen.push(...more);
  const extra = chosen.length < n ? await fillQuestions(s.user.id, area, chosen.map((q) => q.id), n - chosen.length) : [];
  const all = [...chosen, ...extra];
  if (!all.length) fail(409, "There aren't enough questions on that yet. Try a broader topic.", "empty");

  const notices = [
    aiNote,
    outOfAI ? `You've used today's ${allow.perDay} AI mock${allow.perDay === 1 ? "" : "s"}, so this one comes from the bank.` : null,
    extra.length ? `The bank has ${chosen.length} question${chosen.length === 1 ? "" : "s"} on this, so ${extra.length} come${extra.length === 1 ? "s" : ""} from nearby topics.` : null,
  ].filter(Boolean);

  // The clock starts when the student presses start (see beginWeakSpot), not while it cooks.
  const shuffled = shuffle(all);
  const [a] = await db.insert(attempts).values({
    userId: s.user.id, kind: "weakspot", ref: input.topic,
    config: { topic: input.topic, subject: input.subject, n: shuffled.length, heat: input.heat, neg: input.neg, reveal: input.reveal, extra: extra.map((q) => q.id), ai: made.length },
    questionIds: shuffled.map((q) => q.id), notice: notices.join(" ") || null,
    startedAt: new Date(), deadlineAt: null,
  }).returning();
  return view(a);
}

function shuffle<T>(xs: T[]) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function own(s: Student, id: string) {
  if (!z.uuid().safeParse(id).success) fail(404, "That mock doesn't exist.", "not_found");
  const [a] = await db.select().from(attempts).where(and(eq(attempts.id, id), eq(attempts.userId, s.user.id), eq(attempts.kind, "weakspot")));
  if (!a) fail(404, "That mock doesn't exist.", "not_found");
  return a!;
}

/** The paper while it runs. In learn mode, answered questions come back with their answer. */
async function view(a: AttemptRow) {
  if (a.finishedAt) return { finished: true as const, report: await reportOf(a) };
  const base = { finished: false as const, id: a.id, topic: a.ref ?? "", config: a.config, notice: a.notice, negative: a.config.neg ? NEGATIVE : 0, n: a.questionIds.length };
  if (!a.deadlineAt) {
    // Cooked, clock not started: the questions stay on the server until it is.
    return { ...base, begun: false as const, durationSec: minutesFor(a.questionIds.length) * 60, secondsLeft: null, questions: [], answers: {}, revealed: {} };
  }
  const qs = await loadQuestions(a.questionIds);
  const answers = await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, a.id));
  const learn = a.config.reveal === "each";
  return {
    ...base,
    begun: true as const,
    durationSec: Math.round((a.deadlineAt.getTime() - a.startedAt.getTime()) / 1000),
    secondsLeft: secondsLeft(a),
    questions: qs.map((q) => ({ ...toPublic(q), part: q.part ?? q.topic })),
    answers: Object.fromEntries(answers.filter((r) => r.pick).map((r) => [r.idx, r.pick as Key])),
    revealed: learn
      ? Object.fromEntries(answers.filter((r) => r.pick).map((r) => {
          const q = qs[r.idx];
          return [r.idx, { correct: keyOf(q), why: q.why }];
        }))
      : {},
  };
}

export async function getWeakSpot(s: Student, id: string) {
  const a = await own(s, id);
  if (!a.finishedAt && expired(a)) {
    await mark(a, a.deadlineAt!);
    return view(await own(s, id));
  }
  return view(a);
}

/** Starts the clock on a cooked mock. Pressing start twice keeps the first start. */
export async function beginWeakSpot(s: Student, id: string) {
  const a = await own(s, id);
  if (!a.finishedAt && !a.deadlineAt) {
    const now = new Date();
    await db.update(attempts).set({ startedAt: now, deadlineAt: new Date(now.getTime() + minutesFor(a.questionIds.length) * 60_000) })
      .where(and(eq(attempts.id, a.id), isNull(attempts.deadlineAt), isNull(attempts.finishedAt)));
  }
  return view(await own(s, id));
}

export const pickInput = z.object({ idx: z.number().int().min(0).max(59), pick: z.enum(["a", "b", "c", "d"]).nullable() });

/** Saves one answer. In learn mode the answer is final and comes back with the right one. */
export async function pickAnswer(s: Student, id: string, input: z.infer<typeof pickInput>) {
  const a = await own(s, id);
  if (a.finishedAt) fail(409, "This mock is already submitted.", "finished");
  if (!a.deadlineAt) fail(409, "Start the clock first.", "not_started");
  if (expired(a)) fail(409, "Time's up.", "time_up");
  if (input.idx >= a.questionIds.length) fail(400, "No such question.");
  const learn = a.config.reveal === "each";
  if (learn && !input.pick) fail(400, "Pick an option.");
  const values = { attemptId: a.id, idx: input.idx, questionId: a.questionIds[input.idx], pick: input.pick, answeredAt: new Date() };
  if (learn) {
    const inserted = await db.insert(attemptAnswers).values(values).onConflictDoNothing().returning();
    if (!inserted.length) fail(409, "You've already answered that one.", "answered");
    const [q] = await loadQuestions([a.questionIds[input.idx]]);
    return { correct: keyOf(q), why: q.why };
  }
  await db.insert(attemptAnswers).values(values)
    .onConflictDoUpdate({ target: [attemptAnswers.attemptId, attemptAnswers.idx], set: { pick: input.pick, answeredAt: new Date() } });
  return { saved: true };
}

/** Marks the mock. Questions answered after the clock (plus grace) don't count. */
export async function submitWeakSpot(s: Student, id: string) {
  const a = await own(s, id);
  if (!a.finishedAt) {
    if (!a.deadlineAt) fail(409, "Start the clock first.", "not_started");
    await mark(a, new Date());
  }
  return reportOf(await own(s, id));
}

async function reportOf(a: AttemptRow) {
  const qs = await loadQuestions(a.questionIds);
  const answers = await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, a.id));
  const byIdx = new Map(answers.map((r) => [r.idx, r]));
  const extra = new Set(a.config.extra ?? []);
  const parts = new Map<string, { got: number; of: number }>();
  const rows = a.questionIds.map((qid, i) => {
    const q = qs.find((x) => x.id === qid);
    const r = byIdx.get(i);
    const pick = (r?.pick as Key | null) ?? null;
    const status = !pick || r?.correct === null ? "skipped" : r?.correct ? "right" : "wrong";
    if (q && !extra.has(qid)) {
      const raw = (q.part ?? q.topic).trim();
      const label = raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
      const p = parts.get(label) ?? { got: 0, of: 0 };
      p.of++;
      if (status === "right") p.got++;
      parts.set(label, p);
    }
    return {
      idx: i, id: qid, tag: q?.tag ?? "", text: q?.text ?? "(removed)", opts: q?.options ?? [],
      yours: pick, correct: q ? keyOf(q) : null, answer: q ? answerText(q) : "", why: q?.why ?? "",
      status, extra: extra.has(qid), yourText: pick && q ? q.options[KEYS.indexOf(pick)] : null,
    };
  });
  // The last finished run on the same topic, for "last time → now".
  const [prev] = a.finishedAt
    ? await db.select({ right: attempts.right, n: sql<number>`cardinality(${attempts.questionIds})` }).from(attempts)
        .where(and(eq(attempts.userId, a.userId), eq(attempts.kind, "weakspot"), sql`lower(${attempts.ref}) = lower(${a.ref ?? ""})`, lt(attempts.finishedAt, a.finishedAt)))
        .orderBy(desc(attempts.finishedAt)).limit(1)
    : [];
  return {
    id: a.id, topic: a.ref ?? "", config: a.config, notice: a.notice,
    before: prev?.n ? Math.round((prev.right / prev.n) * 100) : null,
    right: a.right, wrong: a.wrong, skipped: a.skipped, score: a.score ?? 0, total: a.questionIds.length,
    seconds: a.seconds ?? 0, timeUp: a.deadlineAt && a.finishedAt ? a.finishedAt >= a.deadlineAt : false,
    negative: a.config.neg ? NEGATIVE : 0, aura: a.aura,
    parts: [...parts.entries()].map(([label, p]) => ({ label, ...p })).sort((x, y) => x.got / x.of - y.got / y.of),
    rows,
  };
}
