/** Admin tools for everything that isn't a question: current affairs, exam dates, mocks, messages, AI settings. */
import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { attempts, caOneLiners, contactMessages, currentAffairs, exams, mocks, questions } from "../db/schema";
import { aiReady, aiSettings, dailySpend, mockCostEstimate, saveAISettings, spentThisMonth, type AISettings, type Tier } from "../ai";
import { areaFor, plain, topicKeyFor } from "../content/classify";
import { materialFor, write } from "./writer";
import { fail, type Viewer } from "../http";
import { buildMockPaper, FULL_PATTERN } from "../content/mocks";
import { LOG_COLORS, logAdmin } from "./admin";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-03.");

/* ── Current affairs ──────────────────────────────────────────────── */

export const CA_CATEGORIES = ["J&K", "National", "International", "Economy", "Science & Tech", "Sports", "Awards", "Schemes"] as const;

export const storyInput = z.object({
  day,
  category: z.enum(CA_CATEGORIES),
  headline: z.string().trim().min(5).max(160),
  summary: z.string().trim().min(10).max(800),
  angle: z.string().trim().min(5).max(300).describe("How an exam might ask about it."),
  position: z.number().int().min(0).max(99).default(0),
});

export async function caDay(d: string) {
  const [stories, lines] = await Promise.all([
    db.select().from(currentAffairs).where(eq(currentAffairs.day, d)).orderBy(asc(currentAffairs.position), asc(currentAffairs.createdAt)),
    db.select().from(caOneLiners).where(eq(caOneLiners.day, d)).orderBy(asc(caOneLiners.position)),
  ]);
  return { day: d, stories, oneLiners: lines };
}

export async function addStory(v: Viewer, input: z.infer<typeof storyInput>) {
  const [row] = await db.insert(currentAffairs).values(input).returning();
  await logAdmin(v, `You added a current affairs story for ${input.day}: “${input.headline}”.`, LOG_COLORS.approve);
  return row;
}

export async function updateStory(id: string, input: z.infer<typeof storyInput>) {
  const [row] = await db.update(currentAffairs).set(input).where(eq(currentAffairs.id, id)).returning();
  if (!row) fail(404, "That story is gone.", "not_found");
  return row;
}

export async function deleteStory(id: string) {
  await db.delete(currentAffairs).where(eq(currentAffairs.id, id));
  return { deleted: true };
}

export const linesInput = z.object({ day, lines: z.array(z.string().trim().min(5).max(240)).max(30) });

/** Replaces a day's one-liners with the list given, in order. */
export async function setOneLiners(v: Viewer, input: z.infer<typeof linesInput>) {
  await db.transaction(async (tx) => {
    await tx.delete(caOneLiners).where(eq(caOneLiners.day, input.day));
    if (input.lines.length) await tx.insert(caOneLiners).values(input.lines.map((text, position) => ({ day: input.day, text, position })));
  });
  await logAdmin(v, `You set ${input.lines.length} one-liners for ${input.day}.`, LOG_COLORS.approve);
  return caDay(input.day);
}

/* ── Exam dates ───────────────────────────────────────────────────── */

export const listExams = () => db.select().from(exams).orderBy(asc(exams.name));

export const examInput = z.object({
  name: z.string().trim().min(2).max(60),
  examDate: day.nullable(),
  notificationUrl: z.url().max(400).refine((u) => u.startsWith("https://"), "Use an https link.").nullable(),
});

export async function saveExam(v: Viewer, input: z.infer<typeof examInput>) {
  await db.insert(exams).values({ ...input, updatedAt: new Date() })
    .onConflictDoUpdate({ target: exams.name, set: { examDate: input.examDate, notificationUrl: input.notificationUrl, updatedAt: new Date() } });
  await logAdmin(v, input.examDate ? `You set the ${input.name} exam date to ${input.examDate}.` : `You cleared the ${input.name} exam date.`, LOG_COLORS.setting);
  return listExams();
}

/* ── Contact messages ─────────────────────────────────────────────── */

export async function listMessages(open: boolean) {
  const rows = await db.select().from(contactMessages)
    .where(open ? isNull(contactMessages.handledAt) : undefined)
    .orderBy(desc(contactMessages.createdAt)).limit(100);
  const [{ n }] = await db.select({ n: count() }).from(contactMessages).where(isNull(contactMessages.handledAt));
  return { open: n, messages: rows };
}

export async function markHandled(id: string, handled: boolean) {
  await db.update(contactMessages).set({ handledAt: handled ? new Date() : null }).where(eq(contactMessages.id, id));
  return { handled };
}

/* ── Mocks ────────────────────────────────────────────────────────── */

export async function listAdminMocks() {
  const rows = await db.select({
    m: mocks,
    sittings: sql<number>`(select count(*)::int from attempts a where a.kind = 'mock' and a.ref = "mocks"."id" and a.finished_at is not null)`,
  }).from(mocks).orderBy(asc(mocks.liveAt), asc(mocks.position), asc(mocks.title));
  return rows.map(({ m, sittings }) => ({
    id: m.id, title: m.title, exam: m.exam, type: m.type, meta: m.meta, pro: m.pro, published: m.published,
    minutes: Math.round(m.durationSec / 60), questions: m.questionIds.length, liveAt: m.liveAt?.toISOString() ?? null, sittings,
  }));
}

export const newMockInput = z.object({
  title: z.string().trim().min(4).max(80),
  exam: z.string().trim().min(2).max(60),
  pro: z.boolean().default(false),
  minutes: z.number().int().min(5).max(180).default(40),
  /** Each section and how many questions it takes from which part of the site. */
  sections: z.array(z.object({
    label: z.string().trim().min(2).max(40),
    count: z.number().int().min(1).max(100),
    areas: z.array(z.enum(["jk", "static", "ca", "reasoning", "english"])).min(1),
  })).min(1).max(6).default(FULL_PATTERN.map((s) => ({ ...s, areas: [...s.areas] }))),
});

/** Builds a fresh paper from the live bank, avoiding questions other mocks already use where it can. */
export async function createMock(v: Viewer, input: z.infer<typeof newMockInput>) {
  const id = input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const [exists] = await db.select({ id: mocks.id }).from(mocks).where(eq(mocks.id, id));
  if (exists) fail(409, "A mock with that title already exists.");
  const used = new Set((await db.select({ ids: mocks.questionIds }).from(mocks)).flatMap((r) => r.ids));
  const bank = await db.select({ id: questions.id, area: questions.area, topicKey: questions.topicKey }).from(questions).where(eq(questions.status, "live"));
  const fresh = bank.filter((q) => !used.has(q.id));
  const plan = { id, title: input.title, exam: input.exam, type: "full" as const, pro: input.pro, minutes: input.minutes, sections: input.sections };
  const paper = buildMockPaper(plan, fresh, Date.now()) ?? buildMockPaper(plan, bank, Date.now());
  if (!paper) fail(409, "The bank doesn't have enough live questions for every section yet.", "bank_short");
  const [{ last }] = await db.select({ last: sql<number>`coalesce(max(${mocks.position}), 0)::int` }).from(mocks);
  await db.insert(mocks).values({ ...paper!, position: last + 1, published: false });
  await logAdmin(v, `You made the mock “${input.title}” (unpublished).`, LOG_COLORS.approve);
  return listAdminMocks();
}

export const mockPatch = z.object({ published: z.boolean().optional(), pro: z.boolean().optional(), title: z.string().trim().min(4).max(80).optional() });

export async function updateMock(v: Viewer, id: string, input: z.infer<typeof mockPatch>) {
  const [row] = await db.update(mocks).set(input).where(eq(mocks.id, id)).returning();
  if (!row) fail(404, "That mock doesn't exist.", "not_found");
  if (input.published !== undefined) await logAdmin(v, `You ${input.published ? "published" : "unpublished"} “${row.title}”.`, LOG_COLORS.setting);
  return listAdminMocks();
}

/** Deletes a mock nobody has sat. One with sittings can only be unpublished, so scores stay valid. */
export async function deleteMock(v: Viewer, id: string) {
  const [{ n }] = await db.select({ n: count() }).from(attempts).where(and(eq(attempts.kind, "mock"), eq(attempts.ref, id)));
  if (n > 0) fail(409, "Students have sat this mock. Unpublish it instead, so their results stay.", "has_sittings");
  const [row] = await db.delete(mocks).where(eq(mocks.id, id)).returning();
  if (row) await logAdmin(v, `You deleted the mock “${row.title}”.`, LOG_COLORS.remove);
  return listAdminMocks();
}

/* ── AI settings and spend ────────────────────────────────────────── */

export const aiInput = z.object({
  mix: z.union([z.literal(100), z.literal(70), z.literal(50), z.literal(30)]),
  model: z.enum(["opus", "sonnet", "haiku"]),
  free: z.number().int().min(0).max(10),
  pro: z.number().int().min(5).max(100),
  maxQs: z.number().int().min(10).max(60),
  checker: z.boolean(),
  hold: z.boolean(),
  dupes: z.boolean(),
  pauseAtCap: z.boolean(),
  cap: z.number().int().min(0).max(1_000_000),
  warnAt: z.number().int().min(10).max(100),
});

export async function aiPanel() {
  const [settings, used, days, opus, sonnet, haiku, [mine]] = await Promise.all([
    aiSettings(), spentThisMonth(), dailySpend(14), mockCostEstimate("opus"), mockCostEstimate("sonnet"), mockCostEstimate("haiku"),
    db.execute<{ n: number }>(sql`select count(*)::int as n from attempts where kind = 'weakspot' and coalesce((config->>'ai')::int, 0) > 0
      and started_at >= date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'`).then((r) => r.rows),
  ]);
  return {
    connected: aiReady(), settings,
    estimate: { opus, sonnet, haiku },
    spend: { used, cap: settings.cap, warnAt: settings.warnAt, days, perMock: mine.n ? Math.round((used / mine.n) * 100) / 100 : null },
  };
}

export const compareInput = z.object({ topic: z.string().trim().min(3).max(80) });

/** The same three questions from each model, side by side, so the admin can judge before switching. Nothing is saved to the bank. */
export async function compareModels(v: Viewer, input: z.infer<typeof compareInput>) {
  const area = areaFor("History", input.topic, input.topic);
  const keys = area === "jk" || area === "static" ? [topicKeyFor(area, input.topic, input.topic)].filter((k): k is string => !!k) : [];
  const material = await materialFor([area], keys, plain(input.topic).split(" ").filter((w) => w.length >= 4));
  const tiers: Tier[] = ["opus", "sonnet", "haiku"];
  const out = await Promise.all(tiers.map(async (tier) => {
    try {
      const qs = await write(input.topic, 3, "exam", material.text, tier, v.user.id);
      return { tier, questions: qs.map((q) => ({ text: q.text, options: q.options, correct: q.correct, why: q.why })), error: null };
    } catch (e) {
      return { tier, questions: [], error: e instanceof Error ? e.message : "Failed." };
    }
  }));
  await logAdmin(v, `You compared the three models on “${input.topic}”.`, LOG_COLORS.ai);
  return { topic: input.topic, thin: material.thin, results: out };
}

export async function saveAI(v: Viewer, input: AISettings) {
  const before = await aiSettings();
  await saveAISettings(input);
  const changes = [
    before.cap !== input.cap ? `monthly AI cap ₹${before.cap.toLocaleString("en-IN")} → ₹${input.cap.toLocaleString("en-IN")}` : null,
    before.model !== input.model ? `model ${before.model} → ${input.model}` : null,
    before.mix !== input.mix ? `mix ${before.mix}% bank → ${input.mix}% bank` : null,
  ].filter(Boolean);
  await logAdmin(v, changes.length ? `You changed the AI settings: ${changes.join(", ")}.` : "You changed the AI settings.", LOG_COLORS.ai);
  return aiPanel();
}
