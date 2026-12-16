/** Badges: worked out from real activity, awarded once, with a notification when earned. */
import { and, eq, sql } from "drizzle-orm";
import { BADGE_DEFS, badgeDef, type Badge } from "@/content/badges";
import { db } from "../db";
import { badgesEarned, conversations, items, learnedItems, lessonProgress, lessons, practiceLog, savedItems, speechAttempts, units } from "../db/schema";
import { notify } from "./notify";
import { streakOf } from "./stats";

/** How far the learner is towards each badge. */
async function metrics(userId: string): Promise<Record<string, number>> {
  const streak = await streakOf(userId);
  const lessonsDone = await db.$count(lessonProgress, eq(lessonProgress.userId, userId));
  const accents = await db.selectDistinct({ a: lessons.accent }).from(lessonProgress).innerJoin(lessons, eq(lessons.id, lessonProgress.lessonId)).where(eq(lessonProgress.userId, userId));
  // A British unit counts once every non-Plus lesson in it is done.
  const [ukUnit] = await db.execute<{ n: number }>(sql`
    select count(*)::int as n from ${units} u
    where u.accent = 'uk' and u.published and not exists (
      select 1 from ${lessons} l where l.unit_id = u.id and l.published and not l.plus
      and not exists (select 1 from ${lessonProgress} p where p.lesson_id = l.id and p.user_id = ${userId})
    )`).then((r) => r.rows);
  const [usSpeech] = await db.select({ n: sql<number>`count(*)::int` }).from(speechAttempts)
    .where(and(eq(speechAttempts.userId, userId), eq(speechAttempts.accent, "us"), sql`${speechAttempts.score} >= 0.9`));
  const [perfect] = await db.select({ n: sql<number>`count(*)::int` }).from(speechAttempts)
    .where(and(eq(speechAttempts.userId, userId), sql`${speechAttempts.score} >= 0.98`));
  // Afternoons and late nights, in India time.
  const [arvo] = await db.select({ n: sql<number>`count(distinct ${practiceLog.day})::int` }).from(practiceLog)
    .where(and(eq(practiceLog.userId, userId), eq(practiceLog.accent, "au"), sql`extract(hour from ${practiceLog.createdAt} at time zone 'Asia/Kolkata') between 12 and 16`));
  const [owl] = await db.select({ n: sql<number>`count(distinct ${practiceLog.day})::int` }).from(practiceLog)
    .where(and(eq(practiceLog.userId, userId), sql`extract(hour from ${practiceLog.createdAt} at time zone 'Asia/Kolkata') >= 23`));
  const chats = await db.$count(conversations, and(eq(conversations.userId, userId), sql`${conversations.finishedAt} is not null`));
  const words = await db.$count(learnedItems, eq(learnedItems.userId, userId));
  const [slang] = await db.select({ n: sql<number>`count(*)::int` }).from(savedItems).innerJoin(items, eq(items.id, savedItems.itemId))
    .where(and(eq(savedItems.userId, userId), eq(items.type, "phrase")));
  return {
    "first-words": lessonsDone,
    "streak-7": streak.best,
    "streak-30": streak.best,
    "tri-accent": accents.length,
    chuffed: ukUnit?.n ?? 0,
    "flapped-t": usSpeech?.n ?? 0,
    arvo: arvo?.n ?? 0,
    chatterbox: chats,
    "mic-drop": perfect?.n ?? 0,
    "word-500": words,
    "night-owl": owl?.n ?? 0,
    "slang-50": slang?.n ?? 0,
  };
}

/** Awards any badges newly reached. Returns the ones earned just now. */
export async function checkBadges(userId: string) {
  const have = new Set((await db.select({ id: badgesEarned.badgeId }).from(badgesEarned).where(eq(badgesEarned.userId, userId))).map((r) => r.id));
  if (have.size === BADGE_DEFS.length) return [];
  const m = await metrics(userId);
  const fresh: Badge[] = [];
  for (const def of BADGE_DEFS) {
    if (have.has(def.id) || (m[def.id] ?? 0) < def.goal) continue;
    const rows = await db.insert(badgesEarned).values({ userId, badgeId: def.id }).onConflictDoNothing().returning();
    if (!rows.length) continue;
    const { goal: _g, ...b } = def;
    fresh.push({ ...b, got: "Today" });
    await notify(userId, `badge:${def.id}`, { kind: "badge", title: `Badge unlocked: ${def.name}`, body: def.how, href: "/achievements", icon: "star", tone: "aura" });
  }
  return fresh;
}

const dateLabel = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Every badge, earned or in progress, for the achievements page. */
export async function listBadges(userId: string): Promise<Badge[]> {
  const earned = new Map((await db.select().from(badgesEarned).where(eq(badgesEarned.userId, userId))).map((r) => [r.badgeId, r.earnedAt]));
  const m = await metrics(userId);
  return BADGE_DEFS.map(({ goal, ...b }) => {
    const at = earned.get(b.id);
    if (at) return { ...b, got: dateLabel(at) };
    return { ...b, progress: goal > 1 ? ([Math.min(m[b.id] ?? 0, goal), goal] as [number, number]) : undefined };
  });
}

export { badgeDef };
