/**
 * The content library as the app reads it: every published item, grouped by type and shaped the
 * way the screens expect. Cached in memory for a minute; admin edits clear the cache.
 */
import { and, eq, inArray } from "drizzle-orm";
import type { AccentId } from "@/design/accents";
import type { Clip, Comparison, Expression, GrammarItem, PronItem, Scenario, Word } from "@/content/library";
import { SPEAKING_PROMPTS } from "@/content/library";
import { db } from "../db";
import { items } from "../db/schema";
import { istDay } from "../time";

type Row = typeof items.$inferSelect;

/** An item row as the type the screens use. The id stays the full database id, e.g. "word:knackered". */
export function shape(r: Row) {
  const base = { ...(r.data as object), id: r.id, ...(r.accent ? { accent: r.accent } : {}) };
  return r.type === "scenario" ? { ...base, locked: r.plus } : base;
}

export type Bundle = {
  words: Word[];
  phrases: Expression[];
  sounds: PronItem[];
  clips: Clip[];
  scenarios: Scenario[];
  grammar: GrammarItem[];
  comparisons: Comparison[];
  /** When the library last changed, for caching. */
  version: string;
};

let cache: { at: number; bundle: Bundle } | null = null;

export function clearContentCache() {
  cache = null;
}

export async function contentBundle(): Promise<Bundle> {
  if (cache && Date.now() - cache.at < 60_000) return cache.bundle;
  const rows = await db.select().from(items).where(eq(items.published, true)).orderBy(items.type, items.position, items.id);
  const of = <T>(type: Row["type"]) => rows.filter((r) => r.type === type).map((r) => shape(r) as T);
  const version = String(rows.reduce((m, r) => Math.max(m, r.updatedAt.getTime()), 0));
  const bundle: Bundle = {
    words: of<Word>("word"), phrases: of<Expression>("phrase"), sounds: of<PronItem>("sound"), clips: of<Clip>("clip"),
    scenarios: of<Scenario>("scenario"), grammar: of<GrammarItem>("grammar"), comparisons: of<Comparison>("comparison"), version,
  };
  cache = { at: Date.now(), bundle };
  return bundle;
}

/** Items by id, shaped for the screens. Unpublished ones are left out. */
export async function itemsById(ids: string[]) {
  if (!ids.length) return new Map<string, ReturnType<typeof shape> & { type: Row["type"] }>();
  const rows = await db.select().from(items).where(and(inArray(items.id, [...new Set(ids)]), eq(items.published, true)));
  return new Map(rows.map((r) => [r.id, { ...shape(r), type: r.type }]));
}

/** A small stable number from a string, so each day picks the same things for everyone. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const pick = <T>(list: T[], seed: string) => (list.length ? list[hash(seed) % list.length] : undefined);

/** Today's daily set: the same for everyone, changing at midnight IST. */
export async function dailySet(day = istDay(), accent?: AccentId) {
  const b = await contentBundle();
  const byAccent = <T extends { accent?: AccentId }>(list: T[]) => (accent ? list.filter((x) => x.accent === accent) : list);
  const word = pick(byAccent(b.words), `word:${day}`) ?? b.words[0];
  const phrase = pick(byAccent(b.phrases), `phrase:${day}`) ?? b.phrases[0];
  const clip = pick(byAccent(b.clips).filter((c) => c.questions.some((q) => q.kind === "choice")), `clip:${day}`) ?? b.clips[0];
  const sound = pick(b.sounds, `sound:${day}`) ?? b.sounds[0];
  const scenario = pick(byAccent(b.scenarios).filter((s) => !s.locked && s.turns.length), `scenario:${day}`) ?? b.scenarios.find((s) => !s.locked);
  const prompt = SPEAKING_PROMPTS[hash(`prompt:${day}`) % SPEAKING_PROMPTS.length];
  return { day, word, phrase, clip, sound, scenario, prompt };
}

/** One phrase per accent per day, for the "phrase of the day" on each accent page. */
export async function phraseOfDay(accent: AccentId, day = istDay()) {
  const b = await contentBundle();
  return pick(b.phrases.filter((p) => p.accent === accent), `pod:${accent}:${day}`) ?? null;
}
