/**
 * Progress numbers, all worked out from what learners actually did: the practice log, lesson
 * progress, speaking attempts and learned items.
 */
import { and, eq, gte, sql } from "drizzle-orm";
import type { AccentId } from "@/design/accents";
import { db } from "../db";
import { items, learnedItems, lessonProgress, lessons, practiceLog, speechAttempts } from "../db/schema";
import { addDays, daysBetween, istDay, istDayStart, istWeekday, weekStart } from "../time";

const minutes = (sec: number) => (sec > 0 ? Math.max(1, Math.round(sec / 60)) : 0);

/** Days the learner practised, newest first. */
async function practiceDays(userId: string) {
  const rows = await db.selectDistinct({ day: practiceLog.day }).from(practiceLog).where(eq(practiceLog.userId, userId)).orderBy(sql`${practiceLog.day} desc`);
  return rows.map((r) => r.day);
}

/** Current streak (today, or up to yesterday if today isn't done yet), best streak, and whether today counts yet. */
export async function streakOf(userId: string, today = istDay()) {
  const days = await practiceDays(userId);
  const set = new Set(days);
  const doneToday = set.has(today);
  let current = 0;
  for (let d = doneToday ? today : addDays(today, -1); set.has(d); d = addDays(d, -1)) current++;
  let best = 0;
  let run = 0;
  const asc = [...days].reverse();
  for (let i = 0; i < asc.length; i++) {
    run = i > 0 && daysBetween(asc[i - 1], asc[i]) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return { current, best, doneToday };
}

/** Minutes practised per IST day from `from` to `to` (inclusive). */
async function minutesByDay(userId: string, from: string, to: string) {
  const rows = await db.select({ day: practiceLog.day, sec: sql<number>`sum(${practiceLog.seconds})::int` }).from(practiceLog)
    .where(and(eq(practiceLog.userId, userId), gte(practiceLog.day, from), sql`${practiceLog.day} <= ${to}`))
    .groupBy(practiceLog.day);
  return new Map(rows.map((r) => [r.day, minutes(r.sec)]));
}

export async function todayMinutes(userId: string, today = istDay()) {
  return (await minutesByDay(userId, today, today)).get(today) ?? 0;
}

/** This week, Monday first, and which day today is (0–6). */
export async function weekMinutes(userId: string, today = istDay()) {
  const mon = weekStart(today);
  const by = await minutesByDay(userId, mon, addDays(mon, 6));
  return { week: Array.from({ length: 7 }, (_, i) => by.get(addDays(mon, i)) ?? 0), today: istWeekday(today) };
}

/** The last four weeks, Monday first; days still to come are null. */
export async function fourWeeks(userId: string, today = istDay()) {
  const first = addDays(weekStart(today), -21);
  const by = await minutesByDay(userId, first, today);
  return Array.from({ length: 4 }, (_, w) => Array.from({ length: 7 }, (_, d) => {
    const day = addDays(first, w * 7 + d);
    return day > today ? null : (by.get(day) ?? 0);
  }));
}

export type SkillName = "Speaking" | "Listening" | "Pronunciation" | "Vocabulary" | "Grammar" | "Slang";

/** Share of answers right in the last 30 days, per skill (null where there's nothing yet). */
export async function skills(userId: string, today = istDay()): Promise<Record<SkillName, number | null>> {
  const from = addDays(today, -29);
  const rows = await db.select({ skill: practiceLog.skill, right: sql<number>`sum(${practiceLog.correct})::int`, total: sql<number>`sum(${practiceLog.total})::int` })
    .from(practiceLog).where(and(eq(practiceLog.userId, userId), gte(practiceLog.day, from))).groupBy(practiceLog.skill);
  const ratio = (...names: string[]) => {
    const r = rows.filter((x) => names.includes(x.skill));
    const total = r.reduce((a, x) => a + x.total, 0);
    return total ? r.reduce((a, x) => a + x.right, 0) / total : null;
  };
  const [speech] = await db.select({
    all: sql<number | null>`avg(${speechAttempts.score})::float`,
    sounds: sql<number | null>`avg(${speechAttempts.score}) filter (where ${speechAttempts.ref} like 'sound:%')::float`,
  }).from(speechAttempts).where(and(eq(speechAttempts.userId, userId), gte(speechAttempts.createdAt, istDayStart(from))));
  const pron = ratio("pronunciation");
  return {
    Speaking: speech?.all ?? null,
    Listening: ratio("listening"),
    Pronunciation: pron !== null && speech?.sounds != null ? (pron + speech.sounds) / 2 : (pron ?? speech?.sounds ?? null),
    Vocabulary: ratio("vocabulary"),
    Grammar: ratio("grammar"),
    Slang: ratio("slang"),
  };
}

const SPEAKING_SKILLS = ["speaking", "pronunciation", "conversation"];

export async function totals(userId: string) {
  const [log] = await db.select({
    sec: sql<number>`coalesce(sum(${practiceLog.seconds}), 0)::int`,
    speakSec: sql<number>`coalesce(sum(${practiceLog.seconds}) filter (where ${practiceLog.skill} in ('speaking', 'pronunciation', 'conversation')), 0)::int`,
  }).from(practiceLog).where(eq(practiceLog.userId, userId));
  const lessonsDone = await db.$count(lessonProgress, eq(lessonProgress.userId, userId));
  const wordsLearned = await db.$count(learnedItems, eq(learnedItems.userId, userId));
  return { minutesTotal: minutes(log?.sec ?? 0), speakingMinutes: minutes(log?.speakSec ?? 0), lessonsDone, wordsLearned };
}

export type TrackStats = { done: number; total: number; minutes: number; words: number; speakingMins: number };

/** Lessons done, minutes, words and speaking time for each accent. */
export async function perAccent(userId: string): Promise<Record<AccentId, TrackStats>> {
  const out: Record<AccentId, TrackStats> = { au: blank(), uk: blank(), us: blank() };
  const totalsQ = await db.select({ accent: lessons.accent, n: sql<number>`count(*)::int` }).from(lessons).where(eq(lessons.published, true)).groupBy(lessons.accent);
  const doneQ = await db.select({ accent: lessons.accent, n: sql<number>`count(*)::int` }).from(lessonProgress)
    .innerJoin(lessons, eq(lessons.id, lessonProgress.lessonId)).where(eq(lessonProgress.userId, userId)).groupBy(lessons.accent);
  const minQ = await db.select({
    accent: practiceLog.accent,
    sec: sql<number>`sum(${practiceLog.seconds})::int`,
    speak: sql<number>`coalesce(sum(${practiceLog.seconds}) filter (where ${practiceLog.skill} in ('speaking', 'pronunciation', 'conversation')), 0)::int`,
  }).from(practiceLog).where(eq(practiceLog.userId, userId)).groupBy(practiceLog.accent);
  const wordQ = await db.select({ accent: items.accent, n: sql<number>`count(*)::int` }).from(learnedItems)
    .innerJoin(items, eq(items.id, learnedItems.itemId)).where(eq(learnedItems.userId, userId)).groupBy(items.accent);
  for (const r of totalsQ) out[r.accent].total = r.n;
  for (const r of doneQ) out[r.accent].done = r.n;
  for (const r of minQ) if (r.accent) Object.assign(out[r.accent], { minutes: minutes(r.sec), speakingMins: minutes(r.speak) });
  for (const r of wordQ) if (r.accent) out[r.accent].words = r.n;
  return out;
}

function blank(): TrackStats {
  return { done: 0, total: 0, minutes: 0, words: 0, speakingMins: 0 };
}

export { SPEAKING_SKILLS };
