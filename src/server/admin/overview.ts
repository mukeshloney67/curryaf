/** The admin overview: headline numbers, the last 30 days, the sign-up funnel and recent changes. */
import { and, eq, gt, gte, lte, sql } from "drizzle-orm";
import { db } from "../db";
import { contactMessages, learners, lessonProgress, memberships, orders, practiceLog, user } from "../db/schema";
import { aiReady, aiSettings, spentThisMonth } from "../ai";
import { razorpayReady } from "../services/billing";
import { prices } from "../plans";
import { emailMode } from "../email";
import { dailySeries, funnel, topPages } from "../learn/analytics";
import { addDays, istDay, istDayStart } from "../time";
import { recentLog } from "./log";

export async function overview() {
  const today = istDay();
  const now = new Date();
  const [learnerCount, signups7, activeToday, active7, lessonsToday, plusNow, revenue30, openMessages] = await Promise.all([
    db.$count(learners),
    db.$count(user, gte(user.createdAt, istDayStart(addDays(today, -6)))),
    db.select({ n: sql<number>`count(distinct ${practiceLog.userId})::int` }).from(practiceLog).where(eq(practiceLog.day, today)).then((r) => r[0]?.n ?? 0),
    db.select({ n: sql<number>`count(distinct ${practiceLog.userId})::int` }).from(practiceLog).where(gte(practiceLog.day, addDays(today, -6))).then((r) => r[0]?.n ?? 0),
    db.$count(lessonProgress, gte(lessonProgress.lastDoneAt, istDayStart(today))),
    db.select({ n: sql<number>`count(distinct ${memberships.userId})::int` }).from(memberships)
      .where(and(eq(memberships.tier, "pro"), lte(memberships.startsAt, now), gt(memberships.endsAt, now))).then((r) => r[0]?.n ?? 0),
    db.select({ n: sql<number>`coalesce(sum(${orders.amount}), 0)::int` }).from(orders)
      .where(and(eq(orders.status, "paid"), gte(orders.paidAt, istDayStart(addDays(today, -29))))).then((r) => Math.round((r[0]?.n ?? 0) / 100)),
    db.$count(contactMessages, sql`${contactMessages.handledAt} is null`),
  ]);
  const [series, steps, pages, log, ai, spent] = await Promise.all([dailySeries(30), funnel(30), topPages(7), recentLog(10), aiSettings(), spentThisMonth()]);
  const p = prices();
  return {
    kpis: { learners: learnerCount, signups7, activeToday, active7, lessonsToday, plusNow, revenue30, openMessages },
    series, funnel: steps, pages, log,
    ai: { connected: aiReady(), spent, cap: ai.cap, warnAt: ai.warnAt },
    setup: {
      ai: aiReady(),
      payments: razorpayReady() && Object.values(p).some(Boolean),
      prices: p,
      email: emailMode(),
      google: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    },
  };
}
