/**
 * Recording what learners do: practice sessions, speaking attempts, and words they've learned.
 * Everything lands in the practice log, which streaks, minutes and skills are counted from.
 */
import { inArray } from "drizzle-orm";
import { z } from "zod";
import type { AccentId } from "@/design/accents";
import { scoreSpeech } from "@/content/scoring";
import { db } from "../db";
import { items, learnedItems, practiceLog, speechAttempts } from "../db/schema";
import type { Learner } from "../http";
import { istDay } from "../time";
import { grantCapped } from "./aura";
import { checkBadges } from "./badges";
import { addHits, addMisses } from "./review";

export type Skill = (typeof practiceLog.$inferInsert)["skill"];

const ACCENT = z.enum(["au", "uk", "us"]);

export async function logPractice(userId: string, e: { skill: Skill; accent: AccentId | null; seconds: number; correct?: number; total?: number; ref?: string | null }) {
  await db.insert(practiceLog).values({
    userId, day: istDay(), skill: e.skill, accent: e.accent, seconds: Math.max(0, Math.min(Math.round(e.seconds), 3600)),
    correct: e.correct ?? 0, total: e.total ?? 0, ref: e.ref ?? null,
  });
}

/** Words and phrases met in a finished lesson, or marked "know it" on a flashcard. */
export async function markLearned(userId: string, itemIds: string[]) {
  const ids = [...new Set(itemIds.filter((id) => id.startsWith("word:") || id.startsWith("phrase:")))];
  if (!ids.length) return 0;
  const known = await db.select({ id: items.id }).from(items).where(inArray(items.id, ids));
  if (!known.length) return 0;
  const rows = await db.insert(learnedItems).values(known.map((k) => ({ userId, itemId: k.id }))).onConflictDoNothing().returning();
  return rows.length;
}

/* ── Practice sessions ────────────────────────────────────────────── */

export const practiceInput = z.object({
  skill: z.enum(["speaking", "pronunciation", "listening", "vocabulary", "grammar", "slang", "challenge"]),
  accent: ACCENT.nullable(),
  seconds: z.number().min(0).max(3600),
  results: z.array(z.object({ item: z.string().max(80).optional(), correct: z.boolean() })).max(100),
  /** Flashcards: items swiped as "know it". */
  known: z.array(z.string().max(80)).max(100).optional(),
});

/** Most aura a day from each practice mode, so grinding one mode doesn't dominate the league. */
const PRACTICE_CAP = 80;

export async function practiceSession(l: Learner, input: z.infer<typeof practiceInput>) {
  const userId = l.user.id;
  const right = input.results.filter((r) => r.correct);
  const wrong = input.results.filter((r) => !r.correct);
  await logPractice(userId, { skill: input.skill, accent: input.accent, seconds: input.seconds, correct: right.length, total: input.results.length });
  await addMisses(userId, wrong.flatMap((r) => (r.item ? [r.item] : [])));
  await addHits(userId, right.flatMap((r) => (r.item ? [r.item] : [])));
  const learned = await markLearned(userId, [...(input.known ?? []), ...right.flatMap((r) => (r.item ? [r.item] : []))].filter((id) => input.skill === "vocabulary" || input.skill === "slang" || (input.known ?? []).includes(id)));
  const aura = await grantCapped(userId, `practice:${input.skill}:${istDay()}:`, crypto.randomUUID(), right.length * 2 + (input.results.length ? 2 : 0), PRACTICE_CAP, `Practice: ${input.skill}`);
  const badges = await checkBadges(userId);
  return { aura, learned, badges };
}

/* ── Speaking ─────────────────────────────────────────────────────── */

export const speechInput = z.object({
  ref: z.string().max(80).nullable().optional(),
  accent: ACCENT,
  target: z.string().trim().min(1).max(400),
  transcript: z.string().max(1000),
  confidence: z.number().min(0).max(1).optional(),
  seconds: z.number().min(0).max(600).optional(),
  /** "speaking" for phrases and free talk, "pronunciation" for sound drills. */
  skill: z.enum(["speaking", "pronunciation"]).default("speaking"),
});

/** A speaking try: scored again here from the transcript, saved, and counted towards practice. */
export async function recordSpeech(l: Learner, input: z.infer<typeof speechInput>) {
  const userId = l.user.id;
  const { words, score } = scoreSpeech(input.target, input.transcript, input.confidence ?? 1);
  await db.insert(speechAttempts).values({ userId, ref: input.ref ?? null, accent: input.accent, target: input.target, transcript: input.transcript, score, words });
  await logPractice(userId, { skill: input.skill, accent: input.accent, seconds: input.seconds ?? 10, correct: score >= 0.65 ? 1 : 0, total: 1, ref: input.ref ?? null });
  if (input.ref) {
    if (score < 0.65) await addMisses(userId, [input.ref]);
    else await addHits(userId, [input.ref]);
  }
  const aura = score >= 0.65 ? await grantCapped(userId, `speech:${istDay()}:`, crypto.randomUUID(), 3, 45, "Speaking practice") : 0;
  const badges = await checkBadges(userId);
  return { words, score, aura, badges };
}
