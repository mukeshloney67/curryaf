/** Questions as students see them, and how sets are picked from the bank. */
import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import { JK_TOPICS, STATIC_TOPICS } from "@/data/sample";
import { JK_NOTES } from "@/data/notes-jk";
import { STATIC_NOTES_1 } from "@/data/notes-static-1";
import { STATIC_NOTES_2 } from "@/data/notes-static-2";
import { db } from "../db";
import { attemptAnswers, attempts, dailyDrops, questions } from "../db/schema";
import { addDays } from "../time";

export const KEYS = ["a", "b", "c", "d"] as const;
export type Key = (typeof KEYS)[number];
export type QuestionRow = typeof questions.$inferSelect;

/** What a student sees before answering: no answer, no explanation. */
export type PublicQuestion = { id: string; tag: string; text: string; opts: string[] };

export const toPublic = (q: QuestionRow): PublicQuestion => ({ id: q.id, tag: q.tag, text: q.text, opts: q.options });

export const keyOf = (q: Pick<QuestionRow, "correct">) => KEYS[q.correct];
export const answerText = (q: Pick<QuestionRow, "options" | "correct">) => q.options[q.correct] ?? "";

/** Wrong options, in order. */
const wrongKeys = (q: QuestionRow) => KEYS.slice(0, q.options.length).filter((k) => k !== keyOf(q));

/** 50/50: hides two wrong options (one if the question only has three). */
export const fiftyFor = (q: QuestionRow) => wrongKeys(q).slice(0, Math.min(2, wrongKeys(q).length - 1));

/** "Ask chinu": the written hint, or it rules out the last wrong option (one 50/50 leaves alone). */
export function hintFor(q: QuestionRow) {
  if (q.hint) return q.hint;
  const last = wrongKeys(q).at(-1);
  return last ? `psst… it's not “${q.options[KEYS.indexOf(last)]}”.` : "psst… trust your first instinct.";
}

/** Loads questions in the order given. Missing ids are dropped. */
export async function loadQuestions(ids: string[]) {
  if (ids.length === 0) return [];
  const rows = await db.select().from(questions).where(inArray(questions.id, ids));
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter((q): q is QuestionRow => !!q);
}

/* ── Topics ───────────────────────────────────────────────────────── */

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

const STOP = new Set(["the", "and", "for", "with", "from", "into", "india", "indian", "what", "which", "about", "notes", "practice", "questions", "facts", "spaced", "revision", "part", "parts"]);

/** Every name a topic goes by: its title, its tagline, its subtopics and its notes' practice words. */
const TOPIC_NAMES: { key: string; area: "jk" | "static"; names: string[] }[] = [
  ...JK_TOPICS.map((tp) => ({ key: `jk:${tp.id}`, area: "jk" as const, names: [tp.name, tp.short, ...tp.subs, ...tp.subs.map((s) => JK_NOTES[s]?.practice ?? "")] })),
  ...STATIC_TOPICS.map((tp) => ({
    key: `static:${tp.id}`, area: "static" as const,
    names: [tp.name, tp.short, ...tp.subs, ...tp.subs.map((s) => ({ ...STATIC_NOTES_1, ...STATIC_NOTES_2 })[s]?.practice ?? "")],
  })),
].map((x) => ({ ...x, names: x.names.filter(Boolean).map(norm) }));

/** Turns a topic name from a link into the topics it means and the words to search for. */
export function resolveTopic(topic: string | null | undefined, area?: "jk" | "static") {
  if (!topic) return { keys: [] as string[], words: [] as string[] };
  const t = norm(topic.replace(/^j&k\s+/i, ""));
  const pool = TOPIC_NAMES.filter((x) => !area || x.area === area);
  const exact = pool.filter((x) => x.names.includes(t)).map((x) => x.key);
  const words = t.split(" ").filter((w) => w.length >= 3 && !STOP.has(w));
  const keys = exact.length ? exact : pool.filter((x) => x.names.some((n) => words.length > 0 && words.every((w) => n.includes(w)))).map((x) => x.key);
  return { keys: [...new Set(keys)], words: [...new Set(words)] };
}

/** A Postgres text-search query that matches any of the words. */
export const anyWords = (words: string[]) => words.map((w) => w.replace(/[^a-z0-9]/g, "")).filter(Boolean).join(" | ");

/* ── Picking sets ─────────────────────────────────────────────────── */

const live = sql`${questions.status} = 'live'`;

/** Questions this student has already answered, so fresh ones can come first. */
const seenBy = (userId: string) => sql`exists (
  select 1 from ${attemptAnswers} aa join ${attempts} at on at.id = aa.attempt_id
  where aa.question_id = ${questions.id} and at.user_id = ${userId}
)`;

type PickArgs = {
  userId: string; area: QuestionRow["area"][]; keys?: string[]; words?: string[]; exclude?: string[]; limit: number;
  /** Newest first among equals, for current affairs. */
  newest?: boolean;
};

/** On-topic questions first (topic matches beat word matches), unseen before seen, then random (or newest). */
export async function pickQuestions({ userId, area, keys = [], words = [], exclude = [], limit, newest = false }: PickArgs) {
  const q = anyWords(words);
  const onTopic = keys.length || q
    ? sql`(${keys.length ? sql`${questions.topicKey} in ${keys}` : sql`false`} or ${q ? sql`${questions.search} @@ to_tsquery('english', ${q})` : sql`false`})`
    : sql`true`;
  const rows = await db.select().from(questions)
    .where(and(live, inArray(questions.area, area), onTopic, exclude.length ? notInArray(questions.id, exclude) : undefined))
    .orderBy(
      keys.length ? sql`(${questions.topicKey} in ${keys}) desc` : sql`1`,
      q ? sql`ts_rank(${questions.search}, to_tsquery('english', ${q})) desc` : sql`1`,
      sql`${seenBy(userId)} asc`,
      newest ? sql`${questions.createdAt} desc` : sql`random()`,
    )
    .limit(limit);
  return rows;
}

/** Anything live in these areas, unseen first: tops up a set when a topic runs short. */
export const fillQuestions = (userId: string, area: QuestionRow["area"][], exclude: string[], limit: number) =>
  pickQuestions({ userId, area, exclude, limit });

/* ── The daily drop ───────────────────────────────────────────────── */

export const DAILY_SIZE = 15;
const DAILY_MIX: [QuestionRow["area"], number][] = [["jk", 9], ["static", 4], ["ca", 2]];

/** The day's fifteen questions, the same for everyone. Picked the first time anyone asks. */
export async function dailyDrop(day: string): Promise<string[]> {
  const [have] = await db.select().from(dailyDrops).where(eq(dailyDrops.day, day));
  if (have) return have.questionIds;

  // Avoid anything used in the last 30 days' drops, while the bank allows.
  const recent = (await db.select({ ids: dailyDrops.questionIds }).from(dailyDrops)
    .where(sql`${dailyDrops.day} >= ${addDays(day, -30)}`)).flatMap((r) => r.ids);
  const chosen: string[] = [];
  for (const [area, n] of DAILY_MIX) {
    const rows = await db.select({ id: questions.id }).from(questions)
      .where(and(live, eq(questions.area, area), notInArray(questions.id, [...recent, ...chosen, "-"])))
      .orderBy(sql`random()`).limit(n);
    chosen.push(...rows.map((r) => r.id));
  }
  if (chosen.length < DAILY_SIZE) {
    const rows = await db.select({ id: questions.id }).from(questions)
      .where(and(live, inArray(questions.area, ["jk", "static", "ca"]), notInArray(questions.id, [...chosen, "-"])))
      .orderBy(sql`(${questions.id} in ${recent.length ? recent : ["-"]}) asc`, sql`random()`).limit(DAILY_SIZE - chosen.length);
    chosen.push(...rows.map((r) => r.id));
  }
  // Two people opening the drop at once: the first one in wins, both get the same set.
  await db.insert(dailyDrops).values({ day, questionIds: chosen }).onConflictDoNothing();
  const [row] = await db.select().from(dailyDrops).where(eq(dailyDrops.day, day));
  return row.questionIds;
}
