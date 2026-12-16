/**
 * Daily challenges: four quick tasks a day from the daily set (a word, an expression, a listening
 * clip and a speaking prompt), with a bonus for doing all four. Everyone gets the same set; it
 * changes at midnight IST.
 */
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { dailyDone } from "../db/schema";
import type { Learner } from "../http";
import { istDay, istDayStart, addDays } from "../time";
import { grantOnce } from "./aura";
import { checkBadges } from "./badges";
import { dailySet } from "./content";
import { logPractice } from "./activity";

export const TASKS = ["word", "slang", "listen", "speak"] as const;
export type Task = (typeof TASKS)[number];
export const TASK_AURA: Record<Task, number> = { word: 15, slang: 15, listen: 20, speak: 25 };
export const DAILY_BONUS = 60;

export async function daily(l: Learner, day = istDay()) {
  const set = await dailySet(day);
  const done = (await db.select({ task: dailyDone.task }).from(dailyDone).where(and(eq(dailyDone.userId, l.user.id), eq(dailyDone.day, day)))).map((r) => r.task);
  // Wrong answers for the word and slang tasks, picked from the rest of the library.
  return {
    day,
    resetsAt: istDayStart(addDays(day, 1)).toISOString(),
    done,
    aura: TASK_AURA,
    bonus: DAILY_BONUS,
    word: set.word,
    phrase: set.phrase,
    clip: set.clip,
    prompt: set.prompt,
  };
}

export const taskInput = z.object({ seconds: z.number().min(0).max(900).optional() });

export async function completeTask(l: Learner, task: Task, input: z.infer<typeof taskInput>, day = istDay()) {
  const userId = l.user.id;
  const rows = await db.insert(dailyDone).values({ userId, day, task }).onConflictDoNothing().returning();
  let aura = 0;
  if (rows.length) {
    await logPractice(userId, { skill: "challenge", accent: null, seconds: input.seconds ?? 60, correct: 1, total: 1, ref: `daily:${task}` });
    if (await grantOnce(userId, `daily:${day}:${task}`, TASK_AURA[task], `Daily challenge: ${task}`)) aura += TASK_AURA[task];
  }
  const done = (await db.select({ task: dailyDone.task }).from(dailyDone).where(and(eq(dailyDone.userId, userId), eq(dailyDone.day, day)))).map((r) => r.task);
  const all = TASKS.every((t) => done.includes(t));
  if (all && (await grantOnce(userId, `daily:${day}:bonus`, DAILY_BONUS, "All four daily challenges"))) aura += DAILY_BONUS;
  const badges = await checkBadges(userId);
  return { done, all, aura, badges };
}
