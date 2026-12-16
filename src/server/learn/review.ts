/**
 * Personal revision, by spaced repetition (a Leitner system). Anything the learner gets wrong goes
 * into box 0 and comes back tomorrow. Each time they get it right it moves up a box and waits
 * longer: 1, 2, 4, 8, 16, then 32 days. A miss sends it back to box 0.
 */
import { and, asc, eq, inArray, lte, sql } from "drizzle-orm";
import { db } from "../db";
import { items, practiceLog, reviews } from "../db/schema";
import { fail, type Learner } from "../http";
import { currentPlan, FREE_LIMITS, isPlus } from "../plans";
import { addDays, istDay } from "../time";
import { grantOnce } from "./aura";
import { shape } from "./content";
import { logPractice } from "./activity";

export const INTERVALS = [1, 2, 4, 8, 16, 32];

/** Things that can be revised. Clips and scenarios are revised through the lesson that used them, not as cards. */
const REVISABLE = new Set(["word", "phrase", "sound", "grammar", "clip", "scenario"]);

/** Records misses: each item goes (back) into box 0, due tomorrow. */
export async function addMisses(userId: string, itemIds: string[], today = istDay()) {
  const ids = [...new Set(itemIds.filter((id) => REVISABLE.has(id.split(":")[0])))];
  if (!ids.length) return;
  const known = await db.select({ id: items.id }).from(items).where(inArray(items.id, ids));
  const due = addDays(today, 1);
  for (const { id } of known) {
    await db.insert(reviews).values({ userId, itemId: id, box: 0, dueOn: due, misses: 1 })
      .onConflictDoUpdate({ target: [reviews.userId, reviews.itemId], set: { box: 0, dueOn: due, misses: sql`${reviews.misses} + 1`, lastSeenAt: new Date() } });
  }
}

/** Records right answers on items already in revision: up a box, if they were due. */
export async function addHits(userId: string, itemIds: string[], today = istDay()) {
  const ids = [...new Set(itemIds)];
  if (!ids.length) return;
  const rows = await db.select().from(reviews).where(and(eq(reviews.userId, userId), inArray(reviews.itemId, ids), lte(reviews.dueOn, today)));
  for (const r of rows) await move(userId, r.itemId, r.box, true, today);
}

async function move(userId: string, itemId: string, box: number, right: boolean, today: string) {
  const next = right ? Math.min(box + 1, INTERVALS.length - 1) : 0;
  const dueOn = addDays(today, right ? INTERVALS[next] : 1);
  await db.update(reviews).set({
    box: next, dueOn, lastSeenAt: new Date(),
    ...(right ? { hits: sql`${reviews.hits} + 1` } : { misses: sql`${reviews.misses} + 1` }),
  }).where(and(eq(reviews.userId, userId), eq(reviews.itemId, itemId)));
  return { box: next, dueOn };
}

/** How many revision cards the learner has answered today (for the free plan's daily limit). */
async function reviewedToday(userId: string, today: string) {
  return db.$count(practiceLog, and(eq(practiceLog.userId, userId), eq(practiceLog.day, today), eq(practiceLog.skill, "review")));
}

/** The revision page: what's due now, the week ahead, and the things that keep slipping. */
export async function revision(l: Learner, today = istDay()) {
  const userId = l.user.id;
  const rows = await db.select({ r: reviews, i: items }).from(reviews).innerJoin(items, eq(items.id, reviews.itemId))
    .where(and(eq(reviews.userId, userId), eq(items.published, true))).orderBy(asc(reviews.dueOn), sql`${reviews.misses} desc`);
  const card = ({ r, i }: (typeof rows)[number]) => ({
    id: i.id, type: i.type, accent: i.accent, item: shape(i),
    box: r.box, due: r.dueOn, misses: r.misses, hits: r.hits, lastSeen: r.lastSeenAt.toISOString(),
  });
  const due = rows.filter((x) => x.r.dueOn <= today).map(card);
  const week = Array.from({ length: 7 }, (_, d) => {
    const day = addDays(today, d);
    return { day, n: rows.filter((x) => (d === 0 ? x.r.dueOn <= day : x.r.dueOn === day)).length };
  });
  const weak = rows.filter((x) => x.r.misses > x.r.hits).sort((a, b) => b.r.misses - b.r.hits - (a.r.misses - a.r.hits)).map(card);
  const plan = await currentPlan(userId);
  const left = isPlus(plan) ? null : Math.max(0, FREE_LIMITS.reviewsPerDay - (await reviewedToday(userId, today)));
  return { due, week, weak: weak.slice(0, 24), total: rows.length, left, limit: isPlus(plan) ? null : FREE_LIMITS.reviewsPerDay };
}

/** One card answered in a review session. */
export async function grade(l: Learner, itemId: string, right: boolean, today = istDay()) {
  const userId = l.user.id;
  const [r] = await db.select().from(reviews).where(and(eq(reviews.userId, userId), eq(reviews.itemId, itemId)));
  if (!r) fail(404, "That isn't in your revision.", "not_found");
  const plan = await currentPlan(userId);
  if (!isPlus(plan) && (await reviewedToday(userId, today)) >= FREE_LIMITS.reviewsPerDay) {
    fail(402, `That's today's ${FREE_LIMITS.reviewsPerDay} free revision cards. Plus has no limit.`, "plus_needed");
  }
  const out = await move(userId, itemId, r!.box, right, today);
  await logPractice(userId, { skill: "review", accent: null, seconds: 15, correct: right ? 1 : 0, total: 1, ref: itemId });
  await grantOnce(userId, `review:${itemId}:${today}`, 1, "Revision card");
  return out;
}
