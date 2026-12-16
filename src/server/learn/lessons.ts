/** Playing a lesson: what's in it, who can play it, and what finishing it earns. */
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { LessonStep } from "../db/schema";
import { db } from "../db";
import { lessonProgress } from "../db/schema";
import { fail, type Learner } from "../http";
import { currentPlan, isPlus } from "../plans";
import { istDay } from "../time";
import { grantOnce } from "./aura";
import { checkBadges } from "./badges";
import { itemsById } from "./content";
import { findLesson } from "./journey";
import { logPractice, markLearned, type Skill } from "./activity";
import { addHits, addMisses } from "./review";
import { streakOf } from "./stats";

/** A flashcard as the player shows it: words and phrases both fit this shape. */
export type Card = { id: string; word: string; ipa: string; meaning: string; example: string; elsewhere?: string; accent?: string };

function cardOf(it: Record<string, unknown> & { id: string; type: string }): Card {
  if (it.type === "phrase") return { id: it.id, word: String(it.text), ipa: "", meaning: String(it.meaning), example: String(it.example), elsewhere: it.when ? String(it.when) : undefined, accent: it.accent as string };
  return { id: it.id, word: String(it.word ?? it.title ?? ""), ipa: String(it.ipa ?? ""), meaning: String(it.meaning ?? ""), example: String(it.example ?? ""), elsewhere: it.elsewhere ? String(it.elsewhere) : undefined, accent: it.accent as string };
}

const stepItems = (s: LessonStep): string[] => ("items" in s ? s.items : "item" in s && s.item ? [s.item] : []);

/** Steps that count towards the score. */
const graded = (s: LessonStep) => s.t !== "intro" && s.t !== "card";

/** The lesson page and the player: details, steps (with flashcards filled in) and access. */
export async function lessonDetail(l: Learner, id: string) {
  const found = await findLesson(l, id);
  if (!found) fail(404, "We can't find that lesson.", "not_found");
  const { row, lesson, unit, prev, next } = found!;
  const plan = await currentPlan(l.user.id);
  const needsPlus = row.plus && !isPlus(plan);
  const lockedByOrder = lesson.status === "locked";
  const steps = row.steps as LessonStep[];
  const byId = await itemsById(steps.filter((s) => s.t === "card").flatMap(stepItems));
  const cards: Record<string, Card> = {};
  for (const [k, v] of byId) cards[k] = cardOf(v as never);
  const [p] = await db.select().from(lessonProgress).where(sql`${lessonProgress.userId} = ${l.user.id} and ${lessonProgress.lessonId} = ${id}`);
  return {
    lesson,
    unit: { id: unit.id, n: unit.n, title: unit.title, blurb: unit.blurb, stage: unit.stage },
    summary: row.summary,
    learn: row.learn,
    steps: needsPlus || lockedByOrder ? [] : steps,
    cards,
    graded: steps.filter(graded).length,
    access: needsPlus ? ("plus" as const) : lockedByOrder ? ("locked" as const) : ("open" as const),
    best: p ? { stars: p.stars, correct: p.bestCorrect, total: p.total, completions: p.completions } : null,
    prev: prev ? { id: prev.id, title: prev.title } : null,
    next: next ? { id: next.id, title: next.title, status: next.status, plus: !!next.plus } : null,
  };
}

export const completeInput = z.object({
  /** One entry per graded step: its index in the lesson and whether it was right first time. */
  results: z.array(z.object({ step: z.number().int().min(0).max(40), correct: z.boolean() })).max(40),
  seconds: z.number().min(0).max(3600),
});

/** Which skill a step practises, for the skills breakdown. */
function skillOf(s: LessonStep): Skill {
  if (s.t === "listen") return "listening";
  if (s.t === "speak") return "speaking";
  const kind = stepItems(s)[0]?.split(":")[0];
  if (kind === "clip") return "listening";
  if (kind === "phrase" || kind === "scenario") return "slang";
  if (kind === "grammar") return "grammar";
  if (kind === "sound") return "pronunciation";
  return "vocabulary";
}

export async function completeLesson(l: Learner, id: string, input: z.infer<typeof completeInput>) {
  const userId = l.user.id;
  const d = await lessonDetail(l, id);
  if (d.access !== "open") fail(d.access === "plus" ? 402 : 403, d.access === "plus" ? "This is a Plus lesson." : "That lesson isn't open yet.", d.access === "plus" ? "plus_needed" : "locked");
  const steps = d.steps as LessonStep[];
  const gradedIdx = steps.map((s, i) => (graded(s) ? i : -1)).filter((i) => i >= 0);
  const byStep = new Map(input.results.filter((r) => gradedIdx.includes(r.step)).map((r) => [r.step, r.correct]));
  const total = gradedIdx.length;
  const correct = gradedIdx.filter((i) => byStep.get(i) === true).length;
  const ratio = total ? correct / total : 1;
  const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1;
  const accent = d.lesson.accent;

  const [before] = await db.select().from(lessonProgress).where(sql`${lessonProgress.userId} = ${userId} and ${lessonProgress.lessonId} = ${id}`);
  await db.insert(lessonProgress).values({ userId, lessonId: id, stars, bestCorrect: correct, total })
    .onConflictDoUpdate({
      target: [lessonProgress.userId, lessonProgress.lessonId],
      set: {
        stars: sql`greatest(${lessonProgress.stars}, ${stars})`, bestCorrect: sql`greatest(${lessonProgress.bestCorrect}, ${correct})`,
        total, completions: sql`${lessonProgress.completions} + 1`, lastDoneAt: new Date(),
      },
    });

  // Minutes and skills: the lesson's time once, then right/total per skill.
  await logPractice(userId, { skill: "lesson", accent, seconds: input.seconds, correct, total, ref: id });
  const perSkill = new Map<Skill, { right: number; of: number }>();
  for (const i of gradedIdx) {
    const k = skillOf(steps[i]);
    const cur = perSkill.get(k) ?? { right: 0, of: 0 };
    perSkill.set(k, { right: cur.right + (byStep.get(i) ? 1 : 0), of: cur.of + 1 });
  }
  for (const [skill, v] of perSkill) await logPractice(userId, { skill, accent, seconds: 0, correct: v.right, total: v.of, ref: id });

  // Revision: wrong answers go in, right ones move up.
  const wrongItems = gradedIdx.filter((i) => byStep.get(i) === false).flatMap((i) => stepItems(steps[i]));
  const rightItems = gradedIdx.filter((i) => byStep.get(i) === true).flatMap((i) => stepItems(steps[i]));
  await addMisses(userId, wrongItems);
  await addHits(userId, rightItems);
  const learnedIds = steps.flatMap(stepItems).filter((x) => x.startsWith("word:") || x.startsWith("phrase:"));
  await markLearned(userId, learnedIds);

  // Aura: the full amount the first time, a little for each replay (once a day).
  const first = !before;
  let aura = 0;
  if (first) {
    const amount = d.lesson.aura + (correct === total ? 10 : 0);
    if (await grantOnce(userId, `lesson:${id}`, amount, `Lesson: ${d.lesson.title}`)) aura = amount;
  } else if (await grantOnce(userId, `lesson:${id}:${istDay()}`, 5, `Replayed: ${d.lesson.title}`)) aura = 5;

  const badges = await checkBadges(userId);
  const streak = await streakOf(userId);
  const cards = await itemsById(learnedIds);
  return {
    first, stars, correct, total, aura, streak: streak.current, badges,
    learned: [...cards.values()].map((c) => (c.type === "phrase" ? String((c as { text?: string }).text) : String((c as { word?: string }).word))).slice(0, 8),
    next: d.next,
  };
}

export async function lessonsDone(userId: string) {
  return db.$count(lessonProgress, eq(lessonProgress.userId, userId));
}
