/**
 * Content management: the library (items), units and lessons. Every save is checked against
 * src/content/schemas.ts, lesson steps must point at items that exist, and the learner-facing
 * cache is cleared so changes show within seconds.
 */
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import type { AccentId } from "@/design/accents";
import { ACCENTED, ACCENT_IDS, BLANK, ITEM_SCHEMAS, ITEM_TYPES, LESSON_KINDS, issues, lessonSteps, slugify, stepRefs, TITLE_FIELD, type ItemType } from "@/content/schemas";
import { ACCENTS } from "@/design/accents";
import { aiOn, ask } from "../ai";
import { db } from "../db";
import { conversations, items, learnedItems, lessons, reviews, savedItems, units, type LessonStep } from "../db/schema";
import { fail, type Viewer } from "../http";
import { clearContentCache } from "../learn/content";
import { logAdmin } from "./log";

/* ── Items ────────────────────────────────────────────────────────── */

export const itemQuery = z.object({
  type: z.enum(ITEM_TYPES).optional(),
  accent: z.enum(ACCENT_IDS).optional(),
  q: z.string().trim().max(80).optional(),
  status: z.enum(["all", "published", "draft"]).default("all"),
  page: z.coerce.number().int().min(1).max(500).default(1),
});

const PAGE = 40;

export async function listItems(f: z.infer<typeof itemQuery>) {
  const where = and(
    f.type ? eq(items.type, f.type) : undefined,
    f.accent ? eq(items.accent, f.accent) : undefined,
    f.q ? or(ilike(items.title, `%${f.q}%`), ilike(items.id, `%${f.q}%`)) : undefined,
    f.status === "published" ? eq(items.published, true) : f.status === "draft" ? eq(items.published, false) : undefined,
  );
  const [rows, total, counts] = await Promise.all([
    db.select({ id: items.id, type: items.type, accent: items.accent, title: items.title, plus: items.plus, published: items.published, updatedAt: items.updatedAt })
      .from(items).where(where).orderBy(asc(items.type), asc(items.position), asc(items.id)).limit(PAGE).offset((f.page - 1) * PAGE),
    db.$count(items, where),
    db.select({ type: items.type, n: sql<number>`count(*)::int` }).from(items).groupBy(items.type),
  ]);
  return {
    items: rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() })),
    total, page: f.page, pages: Math.max(1, Math.ceil(total / PAGE)),
    counts: Object.fromEntries(counts.map((c) => [c.type, c.n])) as Partial<Record<ItemType, number>>,
  };
}

/** Lessons whose steps point at an item. */
async function lessonsUsing(id: string) {
  return db.select({ id: lessons.id, title: lessons.title }).from(lessons).where(sql`${lessons.steps}::text like ${`%"${id}"%`}`).limit(20);
}

export async function getItem(id: string) {
  const [row] = await db.select().from(items).where(eq(items.id, id));
  if (!row) fail(404, "There's no item with that id.", "not_found");
  const usedBy = await lessonsUsing(id);
  return { ...row!, updatedAt: row!.updatedAt.toISOString(), usedBy };
}

export const itemInput = z.object({
  type: z.enum(ITEM_TYPES),
  accent: z.enum(ACCENT_IDS).nullable(),
  data: z.record(z.string(), z.unknown()),
  plus: z.boolean().default(false),
  published: z.boolean().default(true),
});

/** Checks an item's data against its type and returns it cleaned, or fails with every problem listed. */
function checkItem(input: z.infer<typeof itemInput>) {
  const parsed = ITEM_SCHEMAS[input.type].safeParse(input.data);
  if (!parsed.success) fail(422, `Fix these first: ${issues(parsed.error).slice(0, 6).join("; ")}`, "invalid");
  if (ACCENTED[input.type] && !input.accent) fail(422, "Pick the accent this item belongs to.", "invalid");
  const data = parsed.data as Record<string, unknown>;
  const title = String(data[TITLE_FIELD[input.type]] ?? "").slice(0, 120);
  return { data, title, accent: ACCENTED[input.type] ? input.accent : null };
}

export async function createItem(v: Viewer, input: z.infer<typeof itemInput>) {
  const { data, title, accent } = checkItem(input);
  const base = slugify(title) || "item";
  let id = `${input.type}:${base}`;
  for (let n = 2; (await db.$count(items, eq(items.id, id))) > 0; n++) id = `${input.type}:${base}-${n}`;
  const [{ pos }] = await db.select({ pos: sql<number>`coalesce(max(${items.position}), -1)::int + 1` }).from(items).where(eq(items.type, input.type));
  await db.insert(items).values({ id, type: input.type, accent, title, data, plus: input.plus, published: input.published, position: pos, createdBy: v.user.id });
  clearContentCache();
  await logAdmin(v.user.id, `Added ${input.type} “${title}”`, "good");
  return getItem(id);
}

export async function updateItem(v: Viewer, id: string, input: z.infer<typeof itemInput>) {
  const [row] = await db.select().from(items).where(eq(items.id, id));
  if (!row) fail(404, "There's no item with that id.", "not_found");
  if (row!.type !== input.type) fail(422, "An item's type can't change. Make a new one instead.", "invalid");
  const { data, title, accent } = checkItem(input);
  await db.update(items).set({ accent, title, data, plus: input.plus, published: input.published, updatedAt: new Date() }).where(eq(items.id, id));
  clearContentCache();
  await logAdmin(v.user.id, `${input.published ? "Updated" : "Unpublished"} ${input.type} “${title}”`, input.published ? "aura" : "warn");
  return getItem(id);
}

/** Deletes an item nobody uses yet. Anything in a lesson or a learner's history is unpublished instead. */
export async function deleteItem(v: Viewer, id: string) {
  const [row] = await db.select().from(items).where(eq(items.id, id));
  if (!row) fail(404, "There's no item with that id.", "not_found");
  const used = await lessonsUsing(id);
  if (used.length) fail(409, `It's used in ${used.length} ${used.length === 1 ? "lesson" : "lessons"} (${used.slice(0, 3).map((l) => l.id).join(", ")}). Take it out of those first, or unpublish it.`, "in_use");
  const touched = (await Promise.all([
    db.$count(savedItems, eq(savedItems.itemId, id)), db.$count(reviews, eq(reviews.itemId, id)),
    db.$count(learnedItems, eq(learnedItems.itemId, id)), db.$count(conversations, eq(conversations.scenarioId, id)),
  ])).reduce((a, b) => a + b, 0);
  if (touched) fail(409, "Learners have saved, revised or practised this one, so deleting it would erase their history. Unpublish it instead.", "in_use");
  await db.delete(items).where(eq(items.id, id));
  clearContentCache();
  await logAdmin(v.user.id, `Deleted ${row!.type} “${row!.title}”`, "bad");
  return { deleted: true };
}

export const blankItem = (type: ItemType) => BLANK[type];

/* ── Units and lessons ────────────────────────────────────────────── */

export async function listUnits(accent: AccentId) {
  const us = await db.select().from(units).where(eq(units.accent, accent)).orderBy(asc(units.position));
  const ls = await db.select({
    id: lessons.id, unitId: lessons.unitId, position: lessons.position, title: lessons.title, kind: lessons.kind, minutes: lessons.minutes,
    aura: lessons.aura, plus: lessons.plus, published: lessons.published, steps: sql<number>`jsonb_array_length(${lessons.steps})::int`, updatedAt: lessons.updatedAt,
  }).from(lessons).where(eq(lessons.accent, accent)).orderBy(asc(lessons.position));
  return us.map((u) => ({ ...u, updatedAt: u.updatedAt.toISOString(), lessons: ls.filter((l) => l.unitId === u.id).map((l) => ({ ...l, updatedAt: l.updatedAt.toISOString() })) }));
}

export const unitInput = z.object({ title: z.string().trim().min(1).max(80), blurb: z.string().trim().max(240), published: z.boolean() });

export async function updateUnit(v: Viewer, id: string, input: z.infer<typeof unitInput>) {
  const [u] = await db.update(units).set({ ...input, updatedAt: new Date() }).where(eq(units.id, id)).returning();
  if (!u) fail(404, "There's no unit with that id.", "not_found");
  await logAdmin(v.user.id, `Updated unit “${u!.title}” (${ACCENTS[u!.accent].name})`, "aura");
  return { ...u!, updatedAt: u!.updatedAt.toISOString() };
}

export async function getLesson(id: string) {
  const [row] = await db.select().from(lessons).where(eq(lessons.id, id));
  if (!row) fail(404, "There's no lesson with that id.", "not_found");
  const [unit] = await db.select().from(units).where(eq(units.id, row!.unitId));
  const refs = [...new Set(stepRefs(row!.steps as never))];
  const found = refs.length ? await db.select({ id: items.id, title: items.title, type: items.type, published: items.published }).from(items).where(inArray(items.id, refs)) : [];
  return { ...row!, updatedAt: row!.updatedAt.toISOString(), unit: unit ? { id: unit.id, title: unit.title, position: unit.position } : null, refs: found };
}

export const lessonInput = z.object({
  title: z.string().trim().min(1).max(80),
  kind: z.enum(LESSON_KINDS),
  summary: z.string().trim().max(300),
  learn: z.array(z.string().trim().min(1).max(120)).max(6),
  minutes: z.number().int().min(1).max(30),
  aura: z.number().int().min(0).max(200),
  plus: z.boolean(),
  published: z.boolean(),
  steps: z.unknown(),
});

/** Steps checked for shape, and every item they point at must exist. */
async function checkSteps(raw: unknown) {
  const parsed = lessonSteps.safeParse(raw);
  if (!parsed.success) fail(422, `Fix these steps first: ${issues(parsed.error).slice(0, 6).join("; ")}`, "invalid");
  const refs = [...new Set(stepRefs(parsed.data!))];
  if (refs.length) {
    const have = new Set((await db.select({ id: items.id }).from(items).where(inArray(items.id, refs))).map((r) => r.id));
    const missing = refs.filter((r) => !have.has(r));
    if (missing.length) fail(422, `These items don't exist: ${missing.join(", ")}.`, "invalid");
  }
  return parsed.data as LessonStep[];
}

export async function updateLesson(v: Viewer, id: string, input: z.infer<typeof lessonInput>) {
  const [row] = await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.id, id));
  if (!row) fail(404, "There's no lesson with that id.", "not_found");
  const steps = await checkSteps(input.steps);
  await db.update(lessons).set({ ...input, steps, updatedAt: new Date() }).where(eq(lessons.id, id));
  await logAdmin(v.user.id, `${input.published ? "Updated" : "Unpublished"} lesson ${id}: “${input.title}”`, input.published ? "aura" : "warn");
  return getLesson(id);
}

/* ── Drafting lesson steps with AI ────────────────────────────────── */

const ref = z.string().describe("An item id from the list, e.g. word:knackered");
const draftStep = z.union([
  z.object({ t: z.literal("intro") }),
  z.object({ t: z.literal("listen"), item: ref, text: z.string(), prompt: z.string(), options: z.array(z.string()), answer: z.number().int(), why: z.string() }),
  z.object({ t: z.literal("card"), item: ref }),
  z.object({ t: z.literal("match"), items: z.array(ref), pairs: z.array(z.tuple([z.string(), z.string()])) }),
  z.object({ t: z.literal("gap"), item: ref, before: z.string(), after: z.string(), options: z.array(z.string()), answer: z.number().int(), why: z.string() }),
  z.object({ t: z.literal("choice"), item: ref, prompt: z.string(), options: z.array(z.string()), answer: z.number().int(), why: z.string() }),
  z.object({ t: z.literal("speak"), item: ref, text: z.string(), meaning: z.string() }),
]);
const draftOut = z.object({
  summary: z.string().describe("One sentence for the lesson page."),
  learn: z.array(z.string()).max(4).describe("Three short 'You'll learn' bullet points."),
  steps: z.array(draftStep).min(4).max(10),
});

export const draftInput = z.object({ brief: z.string().trim().max(600).optional() });

/** Asks Claude for a lesson built only from items already in the library. Nothing is saved: the admin reviews it first. */
export async function draftLesson(v: Viewer, id: string, input: z.infer<typeof draftInput>) {
  const on = await aiOn("drafting");
  if (!on) fail(503, "AI drafting is off: connect AI Gateway and switch drafting on in AI settings.", "ai_off");
  const [l] = await db.select().from(lessons).where(eq(lessons.id, id));
  if (!l) fail(404, "There's no lesson with that id.", "not_found");
  const pool = await db.select({ id: items.id, type: items.type, title: items.title, data: items.data }).from(items)
    .where(and(eq(items.published, true), or(eq(items.accent, l!.accent), sql`${items.accent} is null`)))
    .orderBy(desc(sql`${items.title} ilike ${`%${l!.title.split(" ")[0]}%`}`), asc(items.position)).limit(70);
  const catalogue = pool.map((p) => {
    const d = p.data as Record<string, unknown>;
    const gist = d.meaning ?? d.setting ?? d.goal ?? d.focus ?? d.prompt ?? "";
    return `${p.id} | ${p.title} | ${String(gist).slice(0, 90)}`;
  }).join("\n");
  const out = await ask({
    job: "lesson-draft", tier: on!.tier, userId: v.user.id, schema: draftOut, maxOutputTokens: 3000,
    system: [
      `You write short lessons for CurryAF, an app where young adults learn ${ACCENTS[l!.accent].long}.`,
      "Build the lesson only from the library items listed. Every item id you use must be copied exactly from the list.",
      "Step types: intro (always first); listen (a line to hear and a question about it); card (one flashcard for a word or phrase item);",
      "match (2–4 [expression, meaning] pairs plus their item ids); gap (a sentence with a missing word and 3 options);",
      "choice (a question with 3 options); speak (a line to say out loud, ideally from a phrase item, with its meaning).",
      "'answer' is the index of the right option, counting from 0. Keep options short and plausible. Wrong options must be clearly wrong to a fluent speaker.",
      "Aim for 6–8 steps, mixing types, ending with a speak step. Warm, clear, no jokes that need cultural context to land.",
    ].join("\n"),
    messages: [{
      role: "user",
      content: `Lesson: "${l!.title}" (kind: ${l!.kind}, about ${l!.minutes} minutes).${input.brief ? `\nBrief from the editor: ${input.brief}` : ""}\n\nLibrary items (id | title | gist):\n${catalogue}`,
    }],
  });
  // The model's answer goes through the same checks as a manual save; bad steps are dropped, not saved.
  const known = new Set(pool.map((p) => p.id));
  const kept = out.steps.filter((s) => {
    const r = stepRefs([s as never]);
    return r.every((x) => known.has(x)) && lessonSteps.element.safeParse(s).success;
  });
  const steps = kept[0]?.t === "intro" ? kept : [{ t: "intro" as const }, ...kept];
  await logAdmin(v.user.id, `Drafted steps for lesson ${id} with AI`, "aura");
  return { summary: out.summary, learn: out.learn.slice(0, 4), steps, dropped: out.steps.length - kept.length };
}
