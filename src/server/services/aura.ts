/** Aura: what answers earn, one-off bonuses, totals and levels. */
import { and, eq, gte, sql } from "drizzle-orm";
import { db, type Tx } from "../db";
import { attempts, auraEvents } from "../db/schema";

/** Per answer in the quiz modes: the numbers shown on the quiz screen. */
export const AURA = { right: 10, wrong: 2, skip: -5 } as const;

/** Mocks pay out on the final score: 5 aura per mark, never below zero. */
export const mockAura = (score: number) => Math.max(0, Math.round(score * 5));

export const LEVEL_SIZE = 200;

export function levelOf(total: number) {
  const t = Math.max(0, total);
  const level = Math.floor(t / LEVEL_SIZE) + 1;
  const into = t % LEVEL_SIZE;
  return { level, toNext: LEVEL_SIZE - into, pct: Math.round((into / LEVEL_SIZE) * 100) };
}

/** Pays a bonus once per key, e.g. "joined" or "quest:fix:2026-12-03". Returns whether it was paid now. */
export async function grantOnce(userId: string, key: string, amount: number, reason: string, tx: Tx | typeof db = db) {
  const rows = await tx.insert(auraEvents).values({ userId, key, amount, reason }).onConflictDoNothing().returning({ id: auraEvents.id });
  return rows.length > 0;
}

/** A student's aura since `from` (all time when left out): answers plus bonuses. */
export async function auraTotal(userId: string, from?: Date) {
  const [a] = await db.select({ n: sql<number>`coalesce(sum(${attempts.aura}), 0)::int` }).from(attempts)
    .where(and(eq(attempts.userId, userId), from ? gte(attempts.startedAt, from) : undefined));
  const [b] = await db.select({ n: sql<number>`coalesce(sum(${auraEvents.amount}), 0)::int` }).from(auraEvents)
    .where(and(eq(auraEvents.userId, userId), from ? gte(auraEvents.createdAt, from) : undefined));
  return (a?.n ?? 0) + (b?.n ?? 0);
}
