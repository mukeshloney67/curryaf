/** The admin panel: the question bank, the review queue, the overview and the activity log. */
import { and, asc, count, desc, eq, ilike, inArray, isNull, ne, notInArray, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "../db";
import { adminLog, attemptAnswers, imports, mocks, questionReports, questions } from "../db/schema";
import { ask, aiSettings, spentThisMonth } from "../ai";
import { fail, type Viewer } from "../http";
import { areaFor, overlap, plain, SUBJECTS, tagFor, topicKeyFor } from "../content/classify";
import { istDay, istDayStart } from "../time";
import { grantOnce } from "./aura";
import { anyWords, KEYS, type QuestionRow } from "./questions";
import { materialFor, newQuestionId } from "./writer";

/* ── Activity log ─────────────────────────────────────────────────── */

export const LOG_COLORS = { approve: "#D4FF3F", ai: "#B9A6FF", fix: "#FF8AD1", setting: "#FFFFFF", remove: "#FF6A2B" } as const;

export async function logAdmin(actor: Viewer | null, text: string, color: string, tx: Tx | typeof db = db) {
  await tx.insert(adminLog).values({ actorId: actor?.user.id ?? null, text, color });
}

export async function recentLog(limit = 6) {
  const rows = await db.select().from(adminLog).orderBy(desc(adminLog.createdAt)).limit(limit);
  return rows.map((r) => ({ text: r.text, color: r.color, at: r.createdAt.toISOString() }));
}

/* ── Questions ────────────────────────────────────────────────────── */

export type AdminQuestion = ReturnType<typeof toAdmin>;

export function toAdmin(q: QuestionRow) {
  return {
    id: q.id, q: q.text, opts: q.options, correct: q.correct, why: q.why, hint: q.hint, subject: q.subject, topic: q.topic, part: q.part,
    difficulty: q.difficulty, source: q.source, exam: q.exam, year: q.year, copied: q.copied, aiSource: q.aiSource, status: q.status,
    used: q.answered, right: q.answered ? Math.round((q.rightCount / q.answered) * 100) : null,
    origin: q.origin, flag: q.flag, flagNote: q.flagNote, updatedAt: q.updatedAt.toISOString(),
  };
}

export const questionInput = z.object({
  q: z.string().trim().min(5, "Write the question.").max(600),
  opts: z.array(z.string().trim().min(1, "Fill every option.").max(200)).min(3).max(4),
  correct: z.number().int().min(0).max(3),
  why: z.string().trim().max(1200).default(""),
  hint: z.string().trim().max(300).nullish(),
  subject: z.enum(SUBJECTS),
  topic: z.string().trim().min(1, "Pick a topic.").max(60),
  part: z.string().trim().max(60).nullish(),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  source: z.enum(["pyq", "pdf", "typed", "ai"]).default("typed"),
  exam: z.string().trim().max(60).nullish(),
  year: z.string().regex(/^(19|20)\d{2}$/, "Year looks wrong.").nullish(),
  copied: z.boolean().default(false),
  aiSource: z.boolean().default(true),
  status: z.enum(["live", "draft", "review", "held"]).default("live"),
}).refine((v) => v.correct < v.opts.length, { message: "The right answer must be one of the options.", path: ["correct"] })
  .refine((v) => new Set(v.opts.map(plain)).size === v.opts.length, { message: "Two options say the same thing.", path: ["opts"] });

export type QuestionInput = z.infer<typeof questionInput>;

/** Everything derived from what the admin typed: which part of the site, which practice topic, the card label. */
function derived(v: QuestionInput) {
  const area = areaFor(v.subject, v.topic, v.q);
  const topicKey = area === "jk" || area === "static" ? topicKeyFor(area, `${v.topic} ${v.part ?? ""}`, v.q) : null;
  return {
    text: v.q, options: v.opts, correct: v.correct, why: v.why, hint: v.hint || null, subject: v.subject, topic: v.topic, part: v.part || null,
    difficulty: v.difficulty, source: v.source, exam: v.exam || null, year: v.year || null, copied: v.copied,
    // Copied material is for the AI to learn from only, never shown word for word.
    aiSource: v.aiSource, status: v.copied && v.status === "live" ? "draft" as const : v.status,
    area, topicKey, tag: tagFor(area, v.subject, v.topic),
  };
}

/** The closest question already in the bank, if the wording overlaps. */
export async function similar(text: string, exclude?: string) {
  const p = plain(text);
  if (p.length < 8) return null;
  const q = anyWords(p.split(" ").filter((w) => w.length >= 4).slice(0, 12));
  const candidates = await db.select({ id: questions.id, text: questions.text }).from(questions)
    .where(and(ne(questions.status, "removed"), exclude ? ne(questions.id, exclude) : undefined,
      q ? or(sql`${questions.search} @@ to_tsquery('english', ${q})`, eq(sql`lower(${questions.text})`, text.toLowerCase())) : undefined))
    .limit(80);
  let best: { id: string; q: string; score: number } | null = null;
  for (const c of candidates) {
    const score = plain(c.text) === p ? 1 : overlap(c.text, text);
    if (score >= 0.6 && (!best || score > best.score)) best = { id: c.id, q: c.text, score };
  }
  return best ? { id: best.id, q: best.q, exact: best.score === 1 } : null;
}

export const listQuery = z.object({
  q: z.string().trim().max(120).default(""),
  subject: z.string().max(40).default("all"),
  difficulty: z.enum(["all", "easy", "medium", "hard"]).default("all"),
  source: z.enum(["all", "pyq", "pdf", "typed", "ai"]).default("all"),
  status: z.enum(["all", "live", "draft", "review", "held"]).default("all"),
  page: z.coerce.number().int().min(0).default(0),
  per: z.coerce.number().int().min(1).max(100).default(8),
});

export async function listQuestions(f: z.infer<typeof listQuery>) {
  const where: SQL[] = [ne(questions.status, "removed")];
  if (f.q) {
    const like = `%${f.q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    where.push(or(eq(questions.id, f.q.replace(/^#/, "")), ilike(questions.text, like), sql`${questions.options}::text ilike ${like}`, ilike(questions.topic, like))!);
  }
  if (f.subject !== "all") where.push(eq(questions.subject, f.subject));
  if (f.difficulty !== "all") where.push(eq(questions.difficulty, f.difficulty));
  if (f.source !== "all") where.push(eq(questions.source, f.source));
  // "review" in the bank's filter means anything waiting on a person: reported or held.
  if (f.status === "review") where.push(inArray(questions.status, ["review", "held"]));
  else if (f.status !== "all") where.push(eq(questions.status, f.status));
  const [rows, [{ n }], [{ all }]] = await Promise.all([
    db.select().from(questions).where(and(...where)).orderBy(desc(questions.updatedAt), desc(questions.id)).limit(f.per).offset(f.page * f.per),
    db.select({ n: count() }).from(questions).where(and(...where)),
    db.select({ all: count() }).from(questions).where(ne(questions.status, "removed")),
  ]);
  return { rows: rows.map(toAdmin), total: n, bankTotal: all, page: f.page, per: f.per };
}

export async function getQuestion(id: string) {
  const [q] = await db.select().from(questions).where(and(eq(questions.id, id), ne(questions.status, "removed")));
  if (!q) fail(404, "No question with that ID.", "not_found");
  return toAdmin(q!);
}

export async function createQuestion(v: Viewer, input: QuestionInput) {
  const twin = await similar(input.q);
  if (twin?.exact) fail(409, `#${twin.id} already asks exactly this.`, `duplicate:${twin.id}`);
  const row = await db.transaction(async (tx) => {
    const [r] = await tx.insert(questions).values({ id: await newQuestionId(tx), ...derived(input), createdBy: v.user.id }).returning();
    await logAdmin(v, `You added #${r.id}: “${clip(r.text)}”.`, LOG_COLORS.approve, tx);
    return r;
  });
  return { question: toAdmin(row), similar: twin };
}

export async function updateQuestion(v: Viewer, id: string, input: QuestionInput) {
  const twin = await similar(input.q, id);
  if (twin?.exact) fail(409, `#${twin.id} already asks exactly this.`, `duplicate:${twin.id}`);
  const [before] = await db.select().from(questions).where(eq(questions.id, id));
  if (!before || before.status === "removed") fail(404, "No question with that ID.", "not_found");
  const next = derived(input);
  const [row] = await db.update(questions).set({
    ...next, updatedAt: new Date(),
    // Approving clears the AI check's flag.
    ...(next.status === "live" && before!.status !== "live" ? { flag: null, flagNote: null } : {}),
  }).where(eq(questions.id, id)).returning();
  await logAdmin(v, `You edited #${id}.`, LOG_COLORS.fix);
  return { question: toAdmin(row), similar: twin };
}

export const bulkInput = z.object({
  ids: z.array(z.string().min(1).max(40)).min(1).max(500),
  subject: z.enum(SUBJECTS).optional(),
  topic: z.string().trim().min(1).max(60).optional(),
  status: z.enum(["live", "draft", "review", "held"]).optional(),
});

export async function bulkUpdate(v: Viewer, input: z.infer<typeof bulkInput>) {
  const rows = await db.select().from(questions).where(and(inArray(questions.id, input.ids), ne(questions.status, "removed")));
  await db.transaction(async (tx) => {
    for (const r of rows) {
      const subject = (input.subject ?? r.subject) as (typeof SUBJECTS)[number];
      const topic = input.topic ?? r.topic;
      const d = derived({ ...toAdmin(r), subject, topic, status: input.status ?? (r.status as QuestionInput["status"]), hint: r.hint } as QuestionInput);
      await tx.update(questions).set({ subject, topic, area: d.area, topicKey: d.topicKey, tag: d.tag, status: input.status ?? r.status, updatedAt: new Date() })
        .where(eq(questions.id, r.id));
    }
    const what = input.topic ? `moved to ${input.subject ?? "the same subject"} › ${input.topic}` : input.status ? `set to ${input.status}` : "updated";
    await logAdmin(v, `You ${what}: ${rows.length} question${rows.length === 1 ? "" : "s"}.`, LOG_COLORS.fix, tx);
  });
  return { updated: rows.length };
}

/** Swaps a removed question out of every mock that uses it, for a live one from the same part of the site. */
async function replaceInMocks(tx: Tx, q: QuestionRow) {
  const using = await tx.select().from(mocks).where(sql`${q.id} = any(${mocks.questionIds})`);
  for (const m of using) {
    const [swap] = await tx.select({ id: questions.id }).from(questions)
      .where(and(eq(questions.status, "live"), eq(questions.area, q.area), notInArray(questions.id, m.questionIds)))
      .orderBy(q.topicKey ? sql`(${questions.topicKey} = ${q.topicKey}) desc` : sql`1`, sql`random()`).limit(1);
    await tx.update(mocks).set({ questionIds: m.questionIds.map((id) => (id === q.id && swap ? swap.id : id)) }).where(eq(mocks.id, m.id));
  }
}

/**
 * Removes questions. One that students have seen is only hidden, so their history and
 * scores stay as they were; one nobody has seen is deleted outright.
 */
export async function removeQuestions(v: Viewer | null, ids: string[], tx?: Tx) {
  const run = async (t: Tx) => {
    const rows = await t.select().from(questions).where(and(inArray(questions.id, ids), ne(questions.status, "removed")));
    for (const r of rows) {
      const [{ seen }] = (await t.execute<{ seen: boolean }>(sql`select (
        ${r.answered} > 0
        or exists(select 1 from attempts where ${r.id} = any(question_ids))
        or exists(select 1 from daily_drops where ${r.id} = any(question_ids))
      ) as seen`)).rows;
      await replaceInMocks(t, r);
      if (seen) await t.update(questions).set({ status: "removed", updatedAt: new Date() }).where(eq(questions.id, r.id));
      else await t.delete(questions).where(eq(questions.id, r.id));
      await t.update(questionReports).set({ resolvedAt: new Date() }).where(and(eq(questionReports.questionId, r.id), isNull(questionReports.resolvedAt)));
    }
    if (v && rows.length) await logAdmin(v, rows.length === 1 ? `You removed #${rows[0].id}: “${clip(rows[0].text)}”.` : `You removed ${rows.length} questions.`, LOG_COLORS.remove, t);
    return rows.length;
  };
  return { removed: tx ? await run(tx) : await db.transaction(run) };
}

const clip = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/* ── Review queue ─────────────────────────────────────────────────── */

/** What students picked on a question, by option. */
async function picksFor(id: string) {
  const rows = await db.select({ pick: attemptAnswers.pick, n: count() }).from(attemptAnswers)
    .where(and(eq(attemptAnswers.questionId, id), sql`${attemptAnswers.pick} is not null`)).groupBy(attemptAnswers.pick);
  return new Map(rows.map((r) => [KEYS.indexOf(r.pick as (typeof KEYS)[number]), r.n]));
}

function reportFlag(reasons: string[]) {
  const all = reasons.join(" ").toLowerCase();
  if (/two|both|same|either/.test(all)) return "TWO OPTIONS LOOK RIGHT";
  if (/wrong|incorrect|should be|not right/.test(all)) return "ANSWER LOOKS WRONG";
  if (/typo|spelling|grammar/.test(all)) return "TYPO";
  return "STUDENT REPORT";
}

async function originText(q: QuestionRow) {
  if (q.origin?.startsWith("import:")) {
    const [, importId, n] = q.origin.split(":");
    const [imp] = z.uuid().safeParse(importId).success ? await db.select({ name: imports.name }).from(imports).where(eq(imports.id, importId)) : [];
    return imp ? `from “${imp.name}”, question ${n}` : "from a PDF import";
  }
  if (q.origin?.startsWith("weakspot:")) return "AI-made for a weak spot mock";
  if (q.source === "ai") return "AI-made";
  if (q.source === "pyq") return `past paper${q.exam ? ` · ${q.exam}` : ""}${q.year ? ` ${q.year}` : ""}`;
  return q.createdBy ? "typed in by an admin" : "from the starting bank";
}

async function bankAverage() {
  const [r] = await db.select({ v: sql<number>`coalesce(sum(${questions.rightCount})::float / nullif(sum(${questions.answered}), 0), 0)` }).from(questions);
  return Math.round((r?.v ?? 0) * 100);
}

export async function reviewQueue() {
  const [reported, held, avg] = await Promise.all([
    db.select({ q: questions, n: count(questionReports.id), reasons: sql<string[]>`array_agg(${questionReports.reason} order by ${questionReports.createdAt} desc)` })
      .from(questionReports).innerJoin(questions, eq(questions.id, questionReports.questionId))
      .where(and(isNull(questionReports.resolvedAt), ne(questions.status, "removed")))
      .groupBy(questions.id).orderBy(desc(count(questionReports.id))),
    db.select().from(questions).where(eq(questions.status, "held")).orderBy(asc(questions.createdAt)),
    bankAverage(),
  ]);
  const reports = await Promise.all(reported.map(async ({ q, n, reasons }) => {
    const picks = await picksFor(q.id);
    const wrongPick = [...picks.entries()].filter(([i]) => i !== q.correct).sort((a, b) => b[1] - a[1])[0];
    const marks: Record<number, string> = { [q.correct]: "MARKED RIGHT" };
    if (wrongPick && wrongPick[1] > 0) marks[wrongPick[0]] = "STUDENTS PICKED";
    const pct = q.answered ? Math.round((q.rightCount / q.answered) * 100) : null;
    const quote = reasons.find((r) => r && !/^something.s off/i.test(r));
    return {
      id: q.id, kind: "reports" as const, bankId: q.id, topic: `${q.subject} › ${q.topic}`, origin: await originText(q),
      flag: reportFlag(reasons), q: q.text, opts: q.options, correct: q.correct, marks,
      problemKicker: `${n} STUDENT REPORT${n === 1 ? "" : "S"}`,
      problem: quote ? `“${quote}”` : "Students flagged this question as off.",
      problemMeta: q.answered ? `Answered ${q.answered === 1 ? "once" : `${q.answered} times`} · ${pct}% got it right · bank average is ${avg}%` : "Nobody has answered it yet.",
      opinion: q.flagNote,
      question: toAdmin(q),
    };
  }));
  const heldItems = await Promise.all(held.map(async (q) => ({
    id: q.id, kind: "held" as const, bankId: q.id, topic: `${q.subject} › ${q.topic}`, origin: await originText(q),
    flag: q.flag ?? "UNCHECKED", q: q.text, opts: q.options, correct: q.correct, marks: { [q.correct]: "AI ANSWER" } as Record<number, string>,
    problemKicker: "WHY IT WAS HELD", problem: q.flagNote ?? "The answer check couldn't confirm it.", problemMeta: "No student has seen this question.",
    opinion: q.flag === "NO SOURCE FOUND"
      ? "Check it against a book you trust. If it holds, approve it: next time the AI will have a source for this fact."
      : "If your source is right, fix the answer and approve. If the AI is right, fix your source question too.",
    question: toAdmin(q),
  })));
  return { reports, held: heldItems, counts: { reports: reports.length, held: heldItems.length } };
}

export const reviewAction = z.object({
  action: z.enum(["keep", "fixed", "approve", "remove"]),
  /** For held questions: the corrected answer, subject or topic before approving. */
  correct: z.number().int().min(0).max(3).optional(),
  subject: z.enum(SUBJECTS).optional(),
  topic: z.string().trim().min(1).max(60).optional(),
});

export const REPORT_BONUS = 25;

export async function decideReview(v: Viewer, id: string, input: z.infer<typeof reviewAction>) {
  const [q] = await db.select().from(questions).where(eq(questions.id, id));
  if (!q || q.status === "removed") fail(404, "That question is gone.", "not_found");
  const open = await db.select().from(questionReports).where(and(eq(questionReports.questionId, id), isNull(questionReports.resolvedAt)));

  return db.transaction(async (tx) => {
    const resolve = () => tx.update(questionReports).set({ resolvedAt: new Date() }).where(and(eq(questionReports.questionId, id), isNull(questionReports.resolvedAt)));
    if (input.action === "remove") {
      await removeQuestions(v, [id], tx);
      if (open.length) await payReporters(tx, open);
      return { done: "removed" };
    }
    if (input.action === "keep" || input.action === "fixed") {
      await resolve();
      if (q!.status === "review" && q!.flag === "STUDENT REPORTS") await tx.update(questions).set({ status: "live", flag: null, updatedAt: new Date() }).where(eq(questions.id, id));
      // A report that led to a fix earns the students who sent it a little aura.
      if (input.action === "fixed") await payReporters(tx, open);
      await logAdmin(v, input.action === "fixed" ? `You fixed a reported question: #${id}.` : `You kept #${id} as it was after reports.`, LOG_COLORS.fix, tx);
      return { done: input.action };
    }
    // Approving a held AI question.
    if (q!.status !== "held") fail(409, "That question isn't waiting for approval.");
    const twin = await similar(q!.text, id);
    if (twin?.exact) fail(409, `#${twin.id} already asks this.`, `duplicate:${twin.id}`);
    const subject = input.subject ?? (q!.subject as (typeof SUBJECTS)[number]);
    const topic = input.topic ?? q!.topic;
    const area = areaFor(subject, topic, q!.text);
    await tx.update(questions).set({
      status: "live", flag: null, flagNote: null, correct: input.correct ?? q!.correct, subject, topic, area,
      topicKey: area === "jk" || area === "static" ? topicKeyFor(area, topic, q!.text) : null, tag: tagFor(area, subject, topic),
      // Once a person has approved it, the AI may learn from it.
      aiSource: true, updatedAt: new Date(),
    }).where(eq(questions.id, id));
    await logAdmin(v, `You approved held AI question #${id}.`, LOG_COLORS.approve, tx);
    return { done: "approved" };
  });
}

async function payReporters(tx: Tx, open: (typeof questionReports.$inferSelect)[]) {
  await tx.update(questionReports).set({ resolvedAt: new Date() }).where(inArray(questionReports.id, open.map((r) => r.id)));
  for (const r of open) if (r.userId) await grantOnce(r.userId, `report:${r.id}`, REPORT_BONUS, "Your report fixed a question", tx);
}

const opinionSchema = z.object({ opinion: z.string().describe("Two or three plain sentences for the admin: is the marked answer right, and what to change so only one option fits.") });

/** A second opinion from the AI on a reported question. Advice only; the admin decides. */
export async function secondOpinion(v: Viewer, id: string) {
  const [q] = await db.select().from(questions).where(eq(questions.id, id));
  if (!q) fail(404, "That question is gone.", "not_found");
  const reasons = (await db.select({ r: questionReports.reason }).from(questionReports).where(and(eq(questionReports.questionId, id), isNull(questionReports.resolvedAt)))).map((r) => r.r);
  const picks = await picksFor(id);
  const material = await materialFor([q!.area as "jk"], q!.topicKey ? [q!.topicKey] : [], plain(`${q!.topic} ${q!.text}`).split(" ").filter((w) => w.length >= 4).slice(0, 8));
  const settings = await aiSettings();
  const out = await ask({
    job: "opinion", tier: settings.model === "haiku" ? "sonnet" : settings.model, userId: v.user.id, schema: opinionSchema, ignoreCap: true,
    system: "You help the admin of a JKSSB exam-prep site review a question students reported. Be specific and brief. Never invent facts; say if you are unsure.",
    messages: [{
      role: "user",
      content: `QUESTION: ${q!.text}\n${q!.options.map((o, i) => `${"ABCD"[i]}) ${o}${i === q!.correct ? "  ← marked right" : ""}${picks.get(i) ? `  (${picks.get(i)} students picked)` : ""}`).join("\n")}\nEXPLANATION: ${q!.why}\nSTUDENT REPORTS: ${reasons.join(" | ") || "(no text)"}\n\nSOURCE MATERIAL:\n${material.text || "(none)"}`,
    }],
  });
  await db.update(questions).set({ flagNote: out.opinion }).where(eq(questions.id, id));
  return { opinion: out.opinion };
}

/* ── Overview ─────────────────────────────────────────────────────── */

export async function overview() {
  const [queue, [{ bank }], subjects, spend, cfg, log, latestImport] = await Promise.all([
    reviewQueue(),
    db.select({ bank: count() }).from(questions).where(ne(questions.status, "removed")),
    db.select({ subject: questions.subject, n: count() }).from(questions).where(eq(questions.status, "live")).groupBy(questions.subject),
    spentThisMonth(), aiSettings(), recentLog(4),
    db.execute<{ id: string; name: string; status: string; found: number; clean: number; flagged_left: number; clean_left: number }>(sql`
      select i.id, i.name, i.status,
        count(c.n)::int as found,
        count(c.n) filter (where c.kind = 'clean')::int as clean,
        count(c.n) filter (where c.kind <> 'clean' and c.decision is null)::int as flagged_left,
        count(c.n) filter (where c.kind = 'clean' and c.decision is null)::int as clean_left
      from imports i left join import_cards c on c.import_id = i.id
      where i.status in ('ready', 'reading')
      group by i.id order by i.created_at desc limit 1`),
  ]);
  const by = new Map(subjects.map((s) => [s.subject, s.n]));
  const weekAgo = new Date(Date.now() - 7 * 86400_000);
  const [nums] = (await db.execute<{ week: number; pyq: number; ai_mocks: number; ai_students: number; ai_qs: number; month_mocks: number; served: number; reported: number }>(sql`
    select
      (select count(*)::int from questions where status <> 'removed' and created_at >= ${weekAgo}) as week,
      (select count(*)::int from questions where status <> 'removed' and source = 'pyq') as pyq,
      (select count(*)::int from attempts where kind = 'weakspot' and started_at >= ${istDayStart(istDay())} and coalesce((config->>'ai')::int, 0) > 0) as ai_mocks,
      (select count(distinct user_id)::int from attempts where kind = 'weakspot' and started_at >= ${istDayStart(istDay())} and coalesce((config->>'ai')::int, 0) > 0) as ai_students,
      (select coalesce(sum((config->>'ai')::int), 0)::int from attempts where kind = 'weakspot' and started_at >= ${istDayStart(istDay())}) as ai_qs,
      (select count(*)::int from attempts where kind = 'weakspot' and started_at >= ${istDayStart(`${istDay().slice(0, 7)}-01`)} and coalesce((config->>'ai')::int, 0) > 0) as month_mocks,
      (select count(*)::int from attempt_answers where answered_at >= ${weekAgo}) as served,
      (select count(*)::int from question_reports where created_at >= ${weekAgo}) as reported`)).rows;
  return {
    week: { added: nums.week, pyq: nums.pyq, aiMocks: nums.ai_mocks, aiStudents: nums.ai_students, aiQuestions: nums.ai_qs,
      perMock: nums.month_mocks ? Math.round(spend / nums.month_mocks) : null,
      reportedPct: nums.served ? Math.round((nums.reported / nums.served) * 1000) / 10 : 0 },
    reports: queue.counts.reports, held: queue.counts.held,
    import: latestImport.rows[0] ? {
      id: latestImport.rows[0].id, name: latestImport.rows[0].name, status: latestImport.rows[0].status,
      found: latestImport.rows[0].found, clean: latestImport.rows[0].clean, flaggedLeft: latestImport.rows[0].flagged_left, cleanLeft: latestImport.rows[0].clean_left,
    } : null,
    bankTotal: bank,
    spend: { used: spend, cap: cfg.cap, warnAt: cfg.warnAt },
    coverage: SUBJECTS.map((label) => ({ label, n: by.get(label) ?? 0 })),
    log,
  };
}
