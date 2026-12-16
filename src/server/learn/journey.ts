/**
 * The learning journey: each accent's units and lessons, and where the learner is in them.
 *
 * Lessons open in order. The learner's level (from onboarding) decides the unit they start in;
 * earlier units stay open to dip into but aren't required. The first lesson not yet done from the
 * starting unit on is "current"; the three after it are open too ("next"); the rest are locked.
 * Plus lessons follow the same order but need Plus to play.
 */
import { and, asc, eq } from "drizzle-orm";
import type { AccentId } from "@/design/accents";
import { LEVEL_START, STAGES, type Lesson, type LessonStatus, type Unit } from "@/content/curriculum";
import { db } from "../db";
import { lessonProgress, lessons, units } from "../db/schema";
import type { Learner } from "../http";

type LessonRow = typeof lessons.$inferSelect;
type UnitRow = typeof units.$inferSelect;

const OPEN_AHEAD = 3;

async function load(accent: AccentId) {
  const us = await db.select().from(units).where(and(eq(units.accent, accent), eq(units.published, true))).orderBy(asc(units.position));
  const ls = await db.select().from(lessons).where(and(eq(lessons.accent, accent), eq(lessons.published, true))).orderBy(asc(lessons.position));
  return { us, ls };
}

async function progress(userId: string) {
  const rows = await db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId));
  return new Map(rows.map((r) => [r.lessonId, r]));
}

/** Statuses for every lesson of one accent, in journey order. */
function statuses(us: UnitRow[], ls: LessonRow[], done: Map<string, { stars: number }>, startStage: number) {
  const ordered = us.flatMap((u) => ls.filter((l) => l.unitId === u.id).map((l) => ({ l, u })));
  const startAt = ordered.findIndex(({ u }) => u.stage >= startStage);
  const from = startAt < 0 ? 0 : startAt;
  const currentAt = ordered.findIndex(({ l }, i) => i >= from && !done.has(l.id));
  const status = new Map<string, LessonStatus>();
  ordered.forEach(({ l }, i) => {
    if (done.has(l.id)) status.set(l.id, "done");
    else if (i === currentAt) status.set(l.id, "current");
    else if (i < from || (currentAt >= 0 && i > currentAt && i <= currentAt + OPEN_AHEAD)) status.set(l.id, "next");
    else status.set(l.id, "locked");
  });
  return { ordered, status, current: currentAt >= 0 ? ordered[currentAt] : null };
}

function lessonView(l: LessonRow, u: UnitRow, status: LessonStatus, stars?: number): Lesson {
  return { id: l.id, accent: l.accent, unit: u.position, index: l.position, title: l.title, kind: l.kind, minutes: l.minutes, aura: l.aura, status, plus: l.plus, stars };
}

/** One accent's units with lesson statuses, plus the lesson to continue with. */
export async function journey(l: Learner, accent: AccentId) {
  const { us, ls } = await load(accent);
  const done = await progress(l.user.id);
  const start = LEVEL_START[l.learner.level] ?? 0;
  const { status, current } = statuses(us, ls, done, accent === l.learner.accent ? start : 0);
  const unitsOut: Unit[] = us.map((u) => {
    const list = ls.filter((x) => x.unitId === u.id).map((x) => lessonView(x, u, status.get(x.id) ?? "locked", done.get(x.id)?.stars));
    return { id: u.id, n: u.position, accent: u.accent, title: u.title, blurb: u.blurb, stage: STAGES[u.stage] ?? STAGES[0], lessons: list, done: list.filter((x) => x.status === "done").length };
  });
  const total = ls.length;
  const doneN = ls.filter((x) => done.has(x.id)).length;
  return {
    accent,
    units: unitsOut,
    current: current ? lessonView(current.l, current.u, "current") : null,
    currentUnit: current ? unitsOut.find((u) => u.id === current.u.id) ?? null : null,
    done: doneN,
    total,
    pct: total ? doneN / total : 0,
  };
}

/** A single lesson with its unit, status and neighbours, or null if it doesn't exist. */
export async function findLesson(l: Learner, id: string) {
  const [row] = await db.select().from(lessons).where(and(eq(lessons.id, id), eq(lessons.published, true)));
  if (!row) return null;
  const j = await journey(l, row.accent);
  const unit = j.units.find((u) => u.id === row.unitId);
  const all = j.units.flatMap((u) => u.lessons);
  const at = all.findIndex((x) => x.id === id);
  if (!unit || at < 0) return null;
  return { row, lesson: all[at], unit, prev: all[at - 1] ?? null, next: all[at + 1] ?? null };
}
