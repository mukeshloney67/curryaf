/**
 * What each kind of content must look like. The admin panel checks every save against these, so a
 * typo can't break a lesson for learners. Shapes match the types in library.ts (without the id and
 * accent, which live in their own columns).
 */
import { z } from "zod";

export const ITEM_TYPES = ["word", "phrase", "sound", "clip", "scenario", "grammar", "comparison"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];
export const ACCENT_IDS = ["au", "uk", "us"] as const;
export const LESSON_KINDS = ["words", "listen", "sounds", "speak", "slang", "chat", "grammar", "check"] as const;

const text = (max = 300) => z.string().trim().min(1, "Can't be empty.").max(max);
const optText = (max = 300) => z.string().trim().max(max).optional();

const pron = z.object({
  ipa: text(60),
  syllables: z.array(text(20)).min(1).max(8),
  stress: z.number().int().min(0).max(7),
  respell: text(60),
}).refine((p) => p.stress < p.syllables.length, { message: "Stress must point at one of the syllables.", path: ["stress"] });

const choice = z.object({
  options: z.array(text(160)).min(2).max(5),
  answer: z.number().int().min(0),
  why: z.string().trim().max(400),
});
const answerInRange = <T extends { options: string[]; answer: number }>(q: T) => q.answer < q.options.length;
const answerMsg = { message: "The answer must be one of the options (counting from 0).", path: ["answer"] };

const question = z.union([
  choice.extend({ kind: z.literal("choice"), prompt: text(200) }).refine(answerInRange, answerMsg),
  choice.extend({ kind: z.literal("gap"), before: z.string().max(200), after: z.string().max(200) }).refine(answerInRange, answerMsg),
]);

const turn = z.object({
  from: z.enum(["them", "you"]),
  text: z.string().trim().max(300),
  options: z.array(z.object({ text: text(200), note: optText(300), best: z.boolean().optional() })).max(4).optional(),
});

export const ITEM_SCHEMAS = {
  word: z.object({ word: text(60), ipa: z.string().trim().max(60), meaning: text(200), example: text(240), elsewhere: optText(120), set: text(40) }),
  phrase: z.object({
    text: text(80), meaning: text(200), formality: z.enum(["slang", "casual", "everyday", "work"]), when: text(240), example: text(240),
    careful: optText(300), vibe: optText(80),
  }),
  sound: z.object({ word: text(40), tip: text(500), focus: text(80), uk: pron, us: pron, au: pron }),
  clip: z.object({
    title: text(80), setting: text(120), level: text(40), ms: z.number().int().min(1000).max(120_000),
    lines: z.array(z.object({ who: text(40), text: text(300) })).min(1).max(20),
    questions: z.array(question).max(6),
  }),
  scenario: z.object({
    title: text(80), where: text(120), minutes: z.number().int().min(1).max(30), level: text(40),
    partner: z.object({ name: text(40), role: text(60) }), goal: text(200),
    turns: z.array(turn).max(20),
  }),
  grammar: z.object({
    topic: text(80), prompt: text(240), options: z.array(text(120)).min(2).max(5), answer: z.number().int().min(0), why: text(500),
    varies: z.object({ uk: optText(160), us: optText(160), au: optText(160) }).partial().optional(),
  }).refine(answerInRange, answerMsg),
  comparison: z.object({
    idea: text(80), uk: text(80), us: text(80), au: text(80), note: text(300),
    say: z.object({ uk: text(200), us: text(200), au: text(200) }),
  }),
} satisfies Record<ItemType, z.ZodType>;

/** Which item types are tied to one accent (the rest cover all three). */
export const ACCENTED: Record<ItemType, boolean> = { word: true, phrase: true, clip: true, scenario: true, sound: false, grammar: false, comparison: false };

/** The field that names an item in lists and search. */
export const TITLE_FIELD: Record<ItemType, string> = { word: "word", phrase: "text", sound: "word", clip: "title", scenario: "title", grammar: "topic", comparison: "idea" };

/** A starting shape for a new item of each type, for the admin's "New" button. */
export const BLANK: Record<ItemType, Record<string, unknown>> = {
  word: { word: "", ipa: "", meaning: "", example: "", set: "Everyday" },
  phrase: { text: "", meaning: "", formality: "everyday", when: "", example: "" },
  sound: {
    word: "", tip: "", focus: "",
    uk: { ipa: "", syllables: [""], stress: 0, respell: "" }, us: { ipa: "", syllables: [""], stress: 0, respell: "" }, au: { ipa: "", syllables: [""], stress: 0, respell: "" },
  },
  clip: { title: "", setting: "", level: "Small talk", ms: 12000, lines: [{ who: "", text: "" }], questions: [] },
  scenario: { title: "", where: "", minutes: 3, level: "Small talk", partner: { name: "", role: "" }, goal: "", turns: [{ from: "them", text: "" }] },
  grammar: { topic: "", prompt: "", options: ["", ""], answer: 0, why: "" },
  comparison: { idea: "", uk: "", us: "", au: "", note: "", say: { uk: "", us: "", au: "" } },
};

const itemRef = z.string().regex(/^(word|phrase|sound|clip|scenario|grammar|comparison):[a-z0-9-]+$/, "Item ids look like word:knackered.");

/** One lesson step. Item references are checked against the library separately. */
export const lessonStep = z.union([
  z.object({ t: z.literal("intro") }),
  z.object({ t: z.literal("listen"), item: itemRef, text: text(300), prompt: text(200), options: z.array(text(160)).min(2).max(5), answer: z.number().int().min(0), why: z.string().max(400) }).refine(answerInRange, answerMsg),
  z.object({ t: z.literal("card"), item: itemRef }),
  z.object({ t: z.literal("match"), items: z.array(itemRef).max(6), pairs: z.array(z.tuple([text(120), text(200)])).min(2).max(6) }),
  z.object({ t: z.literal("gap"), item: itemRef.optional(), before: z.string().max(200), after: z.string().max(200), options: z.array(text(120)).min(2).max(5), answer: z.number().int().min(0), why: z.string().max(400) }).refine(answerInRange, answerMsg),
  z.object({ t: z.literal("choice"), item: itemRef.optional(), prompt: text(300), options: z.array(text(200)).min(2).max(5), answer: z.number().int().min(0), why: z.string().max(400) }).refine(answerInRange, answerMsg),
  z.object({ t: z.literal("speak"), item: itemRef.optional(), text: text(200), meaning: z.string().max(200) }),
]);

export const lessonSteps = z.array(lessonStep).min(2, "A lesson needs at least two steps.").max(16);

/** Item ids a lesson's steps point at. */
export const stepRefs = (steps: z.infer<typeof lessonSteps>) =>
  steps.flatMap((s) => ("items" in s ? s.items : "item" in s && s.item ? [s.item] : []));

/** "Rain check!" → "rain-check". */
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);

/** Zod's issues as one readable line per problem, e.g. "options.1: Can't be empty." */
export function issues(e: z.ZodError) {
  return e.issues.map((i) => `${i.path.join(".") || "item"}: ${i.message}`);
}
