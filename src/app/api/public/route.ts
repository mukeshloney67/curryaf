import { asc } from "drizzle-orm";
import { googleEnabled } from "@/server/auth";
import { db } from "@/server/db";
import { exams } from "@/server/db/schema";
import { handle } from "@/server/http";
import { aiReady, aiSettings } from "@/server/ai";
import { DURATION_DAYS, FREE_LIMITS, prices } from "@/server/plans";
import { razorpayReady } from "@/server/services/billing";
import { publicCounts } from "@/server/services/content";
import { phoneOtpMode } from "@/server/sms";

export const dynamic = "force-dynamic";

/** Things any page may show: counts, the exam list, prices, free-plan limits, sign-in options. */
export const GET = handle(async () => {
  const list = await db.select({ name: exams.name, date: exams.examDate }).from(exams).orderBy(asc(exams.name));
  return {
    counts: await publicCounts(),
    exams: list.map((e) => e.name),
    prices: prices(),
    payments: razorpayReady(),
    freeLimits: FREE_LIMITS,
    packDays: DURATION_DAYS.pack,
    /** Fresh AI weak spot mocks a day on each plan (packs get the Pro number), when AI is switched on. */
    ai: await aiSettings().then((a) => ({ on: aiReady() && a.mix < 100, free: a.free, pro: a.pro })),
    auth: { phoneEnabled: phoneOtpMode() !== "off", phoneDev: phoneOtpMode() === "console", googleEnabled: googleEnabled() },
  };
});
