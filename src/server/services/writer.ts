/**
 * The AI question writer and its answer check. The writer gets the admin's own bank questions
 * and notes on the topic as source material. A second model then answers every question blind,
 * from the same material. Only questions the check confirms go straight to students; the rest
 * are held for review (when the admin has "hold" switched on).
 */
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { JK_TOPICS, STATIC_TOPICS } from "@/data/sample";
import { JK_NOTES } from "@/data/notes-jk";
import { STATIC_NOTES_1 } from "@/data/notes-static-1";
import { STATIC_NOTES_2 } from "@/data/notes-static-2";
import type { NoteBody } from "@/data/notes-index";
import { db, type Tx } from "../db";
import { questions } from "../db/schema";
import { ask, type AISettings, type Tier } from "../ai";
import { overlap, plain, subjectFor, tagFor, topicKeyFor, type Area } from "../content/classify";
import { anyWords, type QuestionRow } from "./questions";

export type Heat = "warm" | "exam" | "brutal";

const HEAT_BRIEF: Record<Heat, string> = {
  warm: "Warm-up level: direct recall of one clear fact. Distractors are plausible but clearly wrong to anyone who has read the notes.",
  exam: "Exam level, pitched like recent JKSSB papers: some questions need two facts joined, distractors include near-misses (neighbouring dates, related places, similar names).",
  brutal: "Hardest level: close options, exact dates and figures, statement-pair questions (\"Which of the statements is correct?\"), and traps that catch half-remembered facts. Still exactly one defensible answer.",
};

/* ── Source material ──────────────────────────────────────────────── */

const ALL_NOTES: Record<string, NoteBody> = { ...JK_NOTES, ...STATIC_NOTES_1, ...STATIC_NOTES_2 };

function noteText(title: string, n: NoteBody) {
  const rows = n.table.rows.map((r) => `- ${r[0]}: ${r[1]} (${r[2]})`).join("\n");
  const secs = n.sections.map(([h, t]) => `${h}: ${t}`).join("\n");
  return `## ${title}\n${n.intro}\n${rows}\n${secs}\nExam trap: ${n.trap}\nCheat line: ${n.cheat}`;
}

/** The notes that belong to the matched topics, best word matches first. */
function notesFor(keys: string[], words: string[]) {
  const subs = [...JK_TOPICS.map((t) => ({ key: `jk:${t.id}`, subs: t.subs })), ...STATIC_TOPICS.map((t) => ({ key: `static:${t.id}`, subs: t.subs }))]
    .filter((t) => keys.includes(t.key)).flatMap((t) => t.subs as readonly string[]);
  const candidates = subs.length ? subs : Object.keys(ALL_NOTES);
  const scored = candidates.map((title) => {
    const n = ALL_NOTES[title];
    const hay = plain(`${title} ${n?.practice ?? ""} ${n?.intro ?? ""}`);
    return { title, n, score: words.filter((w) => hay.includes(w)).length };
  }).filter((x) => x.n && (subs.length || x.score > 0)).sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map((x) => noteText(x.title, x.n!));
}

/** Bank questions the AI may learn from: live, marked as AI source, not copied from someone else. */
async function bankFor(area: Area[], keys: string[], words: string[]) {
  const q = anyWords(words);
  const onTopic = keys.length || q
    ? sql`(${keys.length ? sql`${questions.topicKey} in ${keys}` : sql`false`} or ${q ? sql`${questions.search} @@ to_tsquery('english', ${q})` : sql`false`})`
    : sql`false`;
  return db.select().from(questions)
    .where(and(eq(questions.status, "live"), eq(questions.aiSource, true), eq(questions.copied, false), sql`${questions.area} in ${area}`, onTopic))
    .orderBy(q ? sql`ts_rank(${questions.search}, to_tsquery('english', ${q})) desc` : sql`1`)
    .limit(40);
}

export async function materialFor(area: Area[], keys: string[], words: string[]) {
  const bank = await bankFor(area, keys, words);
  const notes = notesFor(keys, words);
  const lines = bank.map((b) => `- Q: ${b.text} A: ${b.options[b.correct]}. ${b.why}`);
  const text = [notes.join("\n\n"), lines.length ? `## Questions already in the bank\n${lines.join("\n")}` : ""].filter(Boolean).join("\n\n").slice(0, 24_000);
  return { text, bank, thin: !notes.length && bank.length < 3 };
}

/* ── Writing ──────────────────────────────────────────────────────── */

const writtenSchema = z.object({
  questions: z.array(z.object({
    text: z.string().describe("The question, one or two sentences."),
    options: z.array(z.string()).length(4).describe("Exactly four options, all the same kind of thing."),
    correct: z.number().int().min(0).max(3).describe("Index of the one right option."),
    why: z.string().describe("One or two sentences saying why it is right, naming the fact."),
    part: z.string().describe("A 1-4 word sub-topic label, e.g. 'Treaty of Amritsar'."),
    fromMaterial: z.boolean().describe("True only if the source material states the fact this question tests."),
  })),
});

type Written = z.infer<typeof writtenSchema>["questions"][number];

const SYSTEM = `You write multiple-choice questions for students preparing for JKSSB (Jammu & Kashmir Services Selection Board) exams.
Rules:
- Test facts stated in the SOURCE MATERIAL. If the material runs short, you may use widely established facts, but then set fromMaterial to false.
- Never invent a fact. If you are unsure, leave the question out.
- Exactly four options, one clearly right. No "all of the above" or "none of the above".
- Every option is the same kind of thing (four dates, four places, four people).
- Plain Indian English, no trick wording, no negative questions unless the level asks for statement pairs.
- Do not repeat a question that is already in the material's bank list, or ask the same fact twice.`;

export async function write(topic: string, n: number, heat: Heat, material: string, tier: Tier, userId: string | null) {
  const out = await ask({
    job: "write", tier, userId, schema: writtenSchema, maxOutputTokens: 400 * n + 500,
    system: SYSTEM,
    messages: [{
      role: "user",
      content: `TOPIC: ${topic}\nLEVEL: ${HEAT_BRIEF[heat]}\nWRITE: ${n} questions.\n\nSOURCE MATERIAL:\n${material || "(none in the bank yet)"}`,
    }],
  });
  return out.questions.filter((q) => q.options.length === 4 && new Set(q.options.map(plain)).size === 4);
}

/* ── Checking ─────────────────────────────────────────────────────── */

const checkSchema = z.object({
  answers: z.array(z.object({
    n: z.number().int(),
    answer: z.number().int().min(-1).max(3).describe("Index of the right option, or -1 if none is right or two are."),
    supported: z.boolean().describe("True if the source material states the fact needed."),
    note: z.string().describe("One sentence: the fact you relied on, or what is wrong."),
  })),
});

type Verdict = { verdict: "confirmed" | "disagrees" | "no_source"; note: string; answer: number };

/** A second model answers each question without seeing the writer's answer. */
export async function check(items: { text: string; options: string[]; correct: number }[], material: string, tier: Tier, userId: string | null, job = "check"): Promise<Verdict[]> {
  if (!items.length) return [];
  const list = items.map((q, i) => `${i + 1}. ${q.text}\n${q.options.map((o, j) => `   ${"ABCD"[j]}) ${o}`).join("\n")}`).join("\n");
  const out = await ask({
    job, tier, userId, schema: checkSchema, maxOutputTokens: 120 * items.length + 300,
    system: "You check exam questions. Answer each one using the SOURCE MATERIAL first and your own knowledge second. Be strict: if two options could be right, or none is, answer -1.",
    messages: [{ role: "user", content: `SOURCE MATERIAL:\n${material || "(none)"}\n\nQUESTIONS:\n${list}` }],
  });
  return items.map((q, i) => {
    const a = out.answers.find((x) => x.n === i + 1);
    if (!a) return { verdict: "no_source", note: "The check skipped this question.", answer: -1 };
    if (a.answer !== q.correct) return { verdict: "disagrees", note: a.note, answer: a.answer };
    return { verdict: a.supported ? "confirmed" : "no_source", note: a.note, answer: a.answer };
  });
}

/* ── Saving ───────────────────────────────────────────────────────── */

export async function newQuestionId(tx: Tx | typeof db = db) {
  const r = await tx.execute<{ id: string }>(sql`select nextval('question_seq')::text as id`);
  return r.rows[0].id.padStart(4, "0");
}

const FLAG = { disagrees: "DISAGREES WITH YOUR SOURCE", no_source: "NO SOURCE FOUND" } as const;

type Made = { row: QuestionRow; usable: boolean };

/**
 * Writes `n` new questions on a topic and files them in the bank. Returns the ones students
 * may see now; held ones wait in the review queue.
 */
export async function makeQuestions(o: {
  topic: string; area: Area; keys: string[]; words: string[]; n: number; heat: Heat;
  settings: AISettings; userId: string | null; origin: string;
}): Promise<{ usable: QuestionRow[]; held: number; skipped: number }> {
  const material = await materialFor([o.area], o.keys, o.words);
  // Ask for a few spare in case the check or the duplicate filter drops some.
  const drafts = await write(o.topic, Math.min(60, o.n + Math.ceil(o.n / 5) + 1), o.heat, material.text, o.settings.model, o.userId);

  let skipped = 0;
  const fresh: Written[] = [];
  if (o.settings.dupes) {
    const known = (await db.select({ text: questions.text }).from(questions).where(sql`${questions.area} = ${o.area}`)).map((r) => r.text);
    for (const d of drafts) {
      if ([...known, ...fresh.map((f) => f.text)].some((k) => overlap(k, d.text) >= 0.8)) skipped++;
      else fresh.push(d);
    }
  } else fresh.push(...drafts);

  const checkerTier: Tier = o.settings.model === "haiku" ? "haiku" : "sonnet";
  const verdicts = o.settings.checker
    ? await check(fresh, material.text, checkerTier, o.userId)
    : fresh.map((): Verdict => ({ verdict: "confirmed", note: "", answer: -1 }));

  const made: Made[] = [];
  await db.transaction(async (tx) => {
    for (const [i, d] of fresh.entries()) {
      const v = verdicts[i];
      // With the check off, nothing is confirmed, but nothing is held either.
      const ok = !o.settings.checker || v.verdict === "confirmed";
      const held = !ok && o.settings.hold;
      const topicKey = o.area === "jk" || o.area === "static" ? (o.keys[0] ?? topicKeyFor(o.area, `${o.topic} ${d.part}`, d.text)) : null;
      const topicName = o.topic.length <= 40 ? o.topic : d.part;
      const [row] = await tx.insert(questions).values({
        id: await newQuestionId(tx), text: d.text, options: d.options, correct: d.correct, why: d.why,
        area: o.area, subject: subjectFor(o.area, topicKey), topic: topicName, part: d.part,
        tag: tagFor(o.area, "", d.part), topicKey, difficulty: o.heat === "warm" ? "easy" : o.heat === "brutal" ? "hard" : "medium",
        source: "ai", status: held ? "held" : "live", aiSource: false, origin: o.origin,
        flag: ok ? null : FLAG[v.verdict as "disagrees" | "no_source"],
        flagNote: ok ? null : v.verdict === "disagrees" && v.answer >= 0
          ? `The check picked ${"ABCD"[v.answer]} · ${d.options[v.answer]}. ${v.note}`
          : v.note,
      }).returning();
      made.push({ row, usable: !held });
    }
  });
  return { usable: made.filter((m) => m.usable).map((m) => m.row), held: made.filter((m) => !m.usable).length, skipped };
}
