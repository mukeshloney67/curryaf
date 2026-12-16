/** Daily reminders and the Sunday summary: who gets one, when, and only once. */
import { db, freshDb, learner, pool, t } from "./helpers";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { and, eq, like } from "drizzle-orm";
import { updateLearner } from "../src/server/learn/account";
import { sendReminders, sendWeekly } from "../src/server/learn/reminders";

before(freshDb);
after(() => pool.end());

// Sunday 20 December 2026, 20:00 in India.
const SUNDAY_8PM = new Date("2026-12-20T14:30:00Z");
// Same day, 09:00 in India.
const SUNDAY_9AM = new Date("2026-12-20T03:30:00Z");

const remindersFor = (userId: string) => db.select().from(t.notifications).where(and(eq(t.notifications.userId, userId), like(t.notifications.key, "reminder:%")));

test("a reminder goes once a day, only after the chosen time, and not after practising", async () => {
  const idle = await learner();
  const busy = await learner();
  const off = await learner();
  await updateLearner(off, { prefs: { reminders: false } });
  await db.insert(t.practiceLog).values({ userId: busy.user.id, day: "2026-12-20", skill: "lesson", accent: "uk", seconds: 300, correct: 3, total: 3 });

  await sendReminders(SUNDAY_9AM);
  assert.equal((await remindersFor(idle.user.id)).length, 0, "19:30 hasn't come yet at 9am");

  const first = await sendReminders(SUNDAY_8PM);
  assert.ok(first.reminded >= 1);
  assert.equal((await remindersFor(idle.user.id)).length, 1);
  assert.equal((await remindersFor(busy.user.id)).length, 0, "already practised today");
  assert.equal((await remindersFor(off.user.id)).length, 0, "reminders switched off");

  await sendReminders(SUNDAY_8PM);
  assert.equal((await remindersFor(idle.user.id)).length, 1, "never twice in a day");
});

test("the daily-cron mode reminds everyone due, whatever their time", async () => {
  const late = await learner();
  await updateLearner(late, { prefs: { reminderTime: "22:15" } });
  await sendReminders(SUNDAY_9AM, { all: true });
  assert.equal((await remindersFor(late.user.id)).length, 1);
});

test("the weekly summary goes on Sundays to those who asked", async () => {
  const keen = await learner();
  await updateLearner(keen, { prefs: { weeklyEmail: true } });
  await sendWeekly(new Date("2026-12-16T14:30:00Z"));
  const weekly = () => db.select().from(t.notifications).where(and(eq(t.notifications.userId, keen.user.id), like(t.notifications.key, "weekly:%")));
  assert.equal((await weekly()).length, 0, "Wednesday: nothing");
  await sendWeekly(SUNDAY_8PM);
  const rows = await weekly();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].key, "weekly:2026-12-14");
});
