/**
 * Daily reminders and the Sunday summary, sent by the cron route (src/app/api/cron/reminders).
 *
 * A reminder goes to learners who switched reminders on, haven't practised yet today (IST), and
 * whose chosen time has come. It always lands in their notifications; it's also emailed when email
 * is set up and they have a real address. The notification's unique key makes every send
 * once-a-day, so the cron can run as often as you like.
 */
import { and, eq, gte, notExists, sql } from "drizzle-orm";
import { ACCENTS } from "@/design/accents";
import { db } from "../db";
import { learners, lessonProgress, notifications, practiceLog, user } from "../db/schema";
import { PHONE_EMAIL_DOMAIN } from "../auth";
import { emailMode, sendEmail } from "../email";
import { addDays, istDay, istDayStart, istHour, istWeekday, weekStart } from "../time";
import { streakOf, weekMinutes } from "./stats";

const site = () => (process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");
const realEmail = (e: string) => (e.endsWith(PHONE_EMAIL_DOMAIN) ? null : e);
const firstName = (n: string) => n.trim().split(/\s+/)[0] || "there";

/** Records a notice once; true if it's new (so the email goes out once too). */
async function once(userId: string, key: string, n: { kind: string; title: string; body: string; href: string; icon: string; tone: string }) {
  const rows = await db.insert(notifications).values({ userId, key, ...n }).onConflictDoNothing().returning({ id: notifications.id });
  return rows.length > 0;
}

async function mail(to: string | null, subject: string, text: string) {
  if (!to || emailMode() === "off") return false;
  try {
    const r = await sendEmail({ to, subject, text });
    return r.sent;
  } catch {
    return false;
  }
}

/**
 * Sends today's reminders. `all` reminds everyone due today regardless of their chosen time, for
 * hosts that can only run the cron once a day.
 */
export async function sendReminders(now = new Date(), opts: { all?: boolean } = {}) {
  const day = istDay(now);
  const hour = istHour(now);
  const rows = await db.select({ userId: learners.userId, prefs: learners.prefs, accent: learners.accent, name: user.name, email: user.email })
    .from(learners).innerJoin(user, eq(user.id, learners.userId))
    .where(and(
      sql`coalesce((${learners.prefs}->>'reminders')::boolean, true)`,
      notExists(db.select({ x: sql`1` }).from(practiceLog).where(and(eq(practiceLog.userId, learners.userId), eq(practiceLog.day, day)))),
    ));
  let reminded = 0;
  let emailed = 0;
  for (const r of rows) {
    const at = Number((r.prefs.reminderTime ?? "19:30").slice(0, 2));
    if (!opts.all && at > hour) continue;
    const { current } = await streakOf(r.userId, day);
    const title = current ? `Keep your ${current}-day streak going` : "Five minutes of English today?";
    const body = current ? "You haven't practised yet today. One short lesson keeps it alive." : `A quick ${ACCENTS[r.accent].name} lesson is waiting for you.`;
    if (!(await once(r.userId, `reminder:${day}`, { kind: "reminder", title, body, href: "/home", icon: "flame", tone: "flame" }))) continue;
    reminded++;
    const text = [
      `Hi ${firstName(r.name)},`,
      body,
      `Pick up where you left off: ${site()}/home`,
      `You get this because daily reminders are on. Turn them off in Settings: ${site()}/settings#reminders`,
    ].join("\n\n");
    if (await mail(realEmail(r.email), title, text)) emailed++;
  }
  return { checked: rows.length, reminded, emailed };
}

/** On Sundays (IST), a short summary of the week for learners who asked for one. */
export async function sendWeekly(now = new Date()) {
  const day = istDay(now);
  if (istWeekday(day) !== 6) return { sent: 0 };
  const mon = weekStart(day);
  const rows = await db.select({ userId: learners.userId, name: user.name, email: user.email })
    .from(learners).innerJoin(user, eq(user.id, learners.userId))
    .where(sql`coalesce((${learners.prefs}->>'weeklyEmail')::boolean, false)`);
  let sent = 0;
  for (const r of rows) {
    const [{ week }, streak, lessons] = await Promise.all([
      weekMinutes(r.userId, day), streakOf(r.userId, day),
      db.$count(lessonProgress, and(eq(lessonProgress.userId, r.userId), gte(lessonProgress.lastDoneAt, istDayStart(mon)))),
    ]);
    const minutes = week.reduce((a, b) => a + b, 0);
    const days = week.filter((m) => m > 0).length;
    const title = minutes ? `Your week: ${minutes} minutes of English` : "Your week in CurryAF";
    const body = minutes
      ? `${minutes} minutes over ${days} ${days === 1 ? "day" : "days"}, ${lessons} ${lessons === 1 ? "lesson" : "lessons"}, and a ${streak.current}-day streak.`
      : "A quiet week. A five-minute lesson tomorrow is a good restart.";
    if (!(await once(r.userId, `weekly:${mon}`, { kind: "weekly", title, body, href: "/progress", icon: "progress", tone: "aura" }))) continue;
    const text = [`Hi ${firstName(r.name)},`, body, `See your progress: ${site()}/progress`, `Turn these emails off in Settings: ${site()}/settings#reminders`].join("\n\n");
    if (await mail(realEmail(r.email), title, text)) sent++;
  }
  return { sent, week: mon, ended: addDays(mon, 6) };
}
