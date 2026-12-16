/**
 * Aura: the points learners earn for lessons, practice and challenges. Every grant is a row in
 * aura_events with a key, so the same reward can never be paid twice. Earning aura also puts the
 * learner in this week's league.
 */
import { and, eq, gte, sql } from "drizzle-orm";
import { levelOf } from "@/content/curriculum";
import { db, type Tx } from "../db";
import { auraEvents } from "../db/schema";
import { istDay, istDayStart } from "../time";
import { joinLeague } from "./league";

/** Pays `amount` once per key, e.g. "lesson:uk-1-3". Returns whether it was paid now. */
export async function grantOnce(userId: string, key: string, amount: number, reason: string, tx: Tx | typeof db = db) {
  if (amount <= 0) return false;
  const rows = await tx.insert(auraEvents).values({ userId, key, amount, reason }).onConflictDoNothing().returning({ id: auraEvents.id });
  if (rows.length) await joinLeague(userId).catch((e) => console.error("league join failed", e));
  return rows.length > 0;
}

/** Aura earned since `from` (all time when left out). */
export async function auraTotal(userId: string, from?: Date) {
  const [r] = await db.select({ n: sql<number>`coalesce(sum(${auraEvents.amount}), 0)::int` }).from(auraEvents)
    .where(and(eq(auraEvents.userId, userId), from ? gte(auraEvents.createdAt, from) : undefined));
  return r?.n ?? 0;
}

/** Aura earned today (IST) from grants whose key starts with `prefix`. For daily caps. */
export async function auraToday(userId: string, prefix: string) {
  const [r] = await db.select({ n: sql<number>`coalesce(sum(${auraEvents.amount}), 0)::int` }).from(auraEvents)
    .where(and(eq(auraEvents.userId, userId), gte(auraEvents.createdAt, istDayStart(istDay())), sql`${auraEvents.key} like ${prefix + "%"}`));
  return r?.n ?? 0;
}

/** Pays up to `amount`, but never more than `cap` a day for this kind of reward. */
export async function grantCapped(userId: string, prefix: string, key: string, amount: number, cap: number, reason: string) {
  const room = Math.max(0, cap - (await auraToday(userId, prefix)));
  const pay = Math.min(amount, room);
  if (pay > 0) await grantOnce(userId, `${prefix}${key}`, pay, reason);
  return pay;
}

export async function levelFor(userId: string) {
  const aura = await auraTotal(userId);
  return { aura, ...levelOf(aura) };
}
