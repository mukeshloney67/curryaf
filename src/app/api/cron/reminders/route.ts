import { fail, handle } from "@/server/http";
import { sendReminders, sendWeekly } from "@/server/learn/reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Run by the scheduler (vercel.json). Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`.
 * `?all=1` reminds everyone due today at once, for plans that only allow a daily cron.
 */
export const GET = handle(async (req: Request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) fail(503, "Set CRON_SECRET to switch reminders on.", "cron_off");
  if (req.headers.get("authorization") !== `Bearer ${secret}`) fail(401, "Not allowed.", "unauthorised");
  const all = new URL(req.url).searchParams.get("all") === "1";
  const reminders = await sendReminders(new Date(), { all });
  const weekly = await sendWeekly(new Date());
  return { reminders, weekly };
});
