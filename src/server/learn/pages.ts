/**
 * What each main screen needs in one request: home, an accent page, progress, and the practice
 * library. Built from the services in this folder.
 */
import { and, desc, eq, lte } from "drizzle-orm";
import { ACCENT_ORDER, type AccentId } from "@/design/accents";
import { db } from "../db";
import { badgesEarned, dailyDone, lessonProgress, reviews, savedItems, speechAttempts } from "../db/schema";
import type { Learner } from "../http";
import { istDay } from "../time";
import { levelFor } from "./aura";
import { listBadges } from "./badges";
import { contentBundle, dailySet, phraseOfDay } from "./content";
import { conversationsLeft } from "./conversation";
import { journey } from "./journey";
import { leagueView } from "./league";
import { fourWeeks, perAccent, skills, streakOf, todayMinutes, totals, weekMinutes, type SkillName } from "./stats";

async function dueCount(userId: string) {
  return db.$count(reviews, and(eq(reviews.userId, userId), lte(reviews.dueOn, istDay())));
}

const PRACTICE_HREF: Record<SkillName, string> = {
  Speaking: "/practice/speaking", Listening: "/practice/listening", Pronunciation: "/practice/pronunciation",
  Vocabulary: "/practice/vocabulary", Grammar: "/practice/grammar", Slang: "/practice/slang",
};

/** The weakest skill with enough answers to judge, for "practise this next". */
function weakest(s: Record<SkillName, number | null>) {
  const known = (Object.entries(s) as [SkillName, number | null][]).filter(([, v]) => v !== null) as [SkillName, number][];
  if (!known.length) return null;
  const [name, value] = known.reduce((a, b) => (b[1] < a[1] ? b : a));
  return { name, value, href: PRACTICE_HREF[name] };
}

/** Five rows of a league table: the top, or the learner and the people either side of them. */
function around<T extends { you: boolean }>(rows: T[]) {
  const i = rows.findIndex((r) => r.you);
  if (i < 5) return rows.slice(0, 5);
  return rows.slice(Math.min(i - 2, rows.length - 5), Math.min(i - 2, rows.length - 5) + 5);
}

export async function homePage(l: Learner) {
  const userId = l.user.id;
  const accent = l.learner.accent;
  const today = istDay();
  const [journeys, tot, streak, week, level, due, daily, doneToday, league, sk, mins] = await Promise.all([
    Promise.all(ACCENT_ORDER.map((a) => journey(l, a))),
    totals(userId), streakOf(userId), weekMinutes(userId), levelFor(userId), dueCount(userId), dailySet(today),
    db.select({ task: dailyDone.task }).from(dailyDone).where(and(eq(dailyDone.userId, userId), eq(dailyDone.day, today))),
    leagueView(userId), skills(userId), todayMinutes(userId),
  ]);
  const mine = journeys.find((j) => j.accent === accent)!;
  const fresh = tot.lessonsDone === 0;
  const [spoke] = await db.select({ id: speechAttempts.id }).from(speechAttempts).where(eq(speechAttempts.userId, userId)).limit(1);
  const [saved] = await db.select({ id: savedItems.itemId }).from(savedItems).where(eq(savedItems.userId, userId)).limit(1);
  const weak = weakest(sk);
  return {
    accent,
    fresh,
    continue: mine.current && mine.currentUnit ? { lesson: mine.current, unit: { n: mine.currentUnit.n, title: mine.currentUnit.title, done: mine.currentUnit.done, total: mine.currentUnit.lessons.length } } : null,
    today: { minutes: mins, goal: l.learner.dailyMinutes, streak: streak.current, best: streak.best, doneToday: streak.doneToday, week: week.week, weekday: week.today },
    tracks: journeys.map((j) => ({
      accent: j.accent, done: j.done, total: j.total, pct: j.pct,
      stage: j.currentUnit?.stage ?? j.units[0]?.stage ?? null,
      next: j.current ? { id: j.current.id, title: j.current.title, kind: j.current.kind } : null,
    })),
    daily: { word: daily.word, phrase: daily.phrase, clip: daily.clip, sound: daily.sound, scenario: daily.scenario, prompt: daily.prompt, done: doneToday.map((d) => d.task) },
    stats: { ...tot, level },
    due,
    weak,
    league: league.joined ? { tierName: league.tierName, endsAt: league.endsAt, rows: around(league.rows), size: league.rows.length } : null,
    checklist: [
      { id: "path", label: "Set up your path", done: true, href: "/onboarding" },
      { id: "lesson", label: "Finish your first lesson", done: !fresh, href: mine.current ? `/play/${mine.current.id}` : "/practice" },
      { id: "speak", label: "Say something out loud", done: !!spoke, href: "/practice/speaking" },
      { id: "save", label: "Save a word you like", done: !!saved, href: "/practice/vocabulary" },
      { id: "daily", label: "Do a daily challenge", done: doneToday.length > 0, href: "/challenges" },
    ],
  };
}

/** An accent page: the journey plus that accent's extras. */
export async function accentPage(l: Learner, accent: AccentId) {
  const [j, pod, lib, track] = await Promise.all([journey(l, accent), phraseOfDay(accent), contentBundle(), perAccent(l.user.id)]);
  return {
    journey: j,
    track: track[accent],
    phraseOfDay: pod,
    phrases: lib.phrases.filter((p) => p.accent === accent).slice(0, 6),
    clip: lib.clips.find((c) => c.accent === accent) ?? null,
    scenarios: lib.scenarios.filter((s) => s.accent === accent).slice(0, 2),
  };
}

export async function progressPage(l: Learner) {
  const userId = l.user.id;
  const [week, four, sk, tot, acc, streak, level, badges] = await Promise.all([
    weekMinutes(userId), fourWeeks(userId), skills(userId), totals(userId), perAccent(userId), streakOf(userId), levelFor(userId), listBadges(userId),
  ]);
  const recent = await db.select().from(badgesEarned).where(eq(badgesEarned.userId, userId)).orderBy(desc(badgesEarned.earnedAt)).limit(3);
  const latest = recent.map((r) => badges.find((b) => b.id === r.badgeId)!).filter(Boolean);
  const next = badges.filter((b) => !b.got && b.progress).sort((a, b) => b.progress![0] / b.progress![1] - a.progress![0] / a.progress![1]).slice(0, 2);
  return {
    goal: l.learner.dailyMinutes, week: week.week, weekday: week.today, fourWeeks: four, skills: sk, weakest: weakest(sk),
    totals: tot, accents: acc, streak, level, latestBadges: latest, nextBadges: next, aimFor: badges.filter((b) => !b.got).slice(0, 3), empty: tot.lessonsDone === 0 && tot.minutesTotal === 0,
  };
}

/** The practice library: counts per mode, accuracy, and today's limits. */
export async function practicePage(l: Learner) {
  const userId = l.user.id;
  const [sk, due, left, doneToday, lessonsDone] = await Promise.all([
    skills(userId), dueCount(userId), conversationsLeft(userId),
    db.$count(dailyDone, and(eq(dailyDone.userId, userId), eq(dailyDone.day, istDay()))),
    db.$count(lessonProgress, eq(lessonProgress.userId, userId)),
  ]);
  return { skills: sk, due, conversationsLeft: left, challengesDone: doneToday, fresh: lessonsDone === 0 };
}
