/**
 * First-party analytics: page views and a handful of key actions, kept in our own database. No
 * third-party trackers and no cookies: signed-out visits carry a random id from the browser.
 */
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { events } from "../db/schema";
import type { Viewer } from "../http";

/** The events the app sends. Anything else is refused, so the table stays tidy. */
export const EVENT_NAMES = [
  "page_view", "sign_up", "onboarding_done", "lesson_start", "lesson_done", "practice_done", "speech_try",
  "conversation_start", "conversation_done", "challenge_done", "review_done", "checkout_start", "plus_bought", "word_saved",
] as const;

export const eventInput = z.object({
  name: z.enum(EVENT_NAMES),
  path: z.string().max(200).optional(),
  anon: z.string().max(64).optional(),
  props: z.record(z.string().max(40), z.union([z.string().max(120), z.number(), z.boolean()])).optional(),
});

export async function track(v: Viewer | null, input: z.infer<typeof eventInput>) {
  await db.insert(events).values({
    userId: v?.user.id ?? null, anon: input.anon ?? null, name: input.name,
    path: input.path?.split("?")[0] ?? null, props: input.props ?? {},
  });
  return { ok: true };
}

/** Server-side events (sign-ups, purchases) that shouldn't depend on the browser. */
export async function trackServer(userId: string | null, name: (typeof EVENT_NAMES)[number], props: Record<string, string | number | boolean> = {}) {
  await db.insert(events).values({ userId, name, props }).catch(() => undefined);
}

/** Daily counts for the admin panel's charts, oldest first. */
export async function dailySeries(days = 30) {
  const rows = await db.execute<{ day: string; views: number; visitors: number; active: number; signups: number; lessons: number }>(sql`
    with d as (
      select generate_series((now() at time zone 'Asia/Kolkata')::date - ${days - 1}::int, (now() at time zone 'Asia/Kolkata')::date, '1 day')::date as day
    )
    select to_char(d.day, 'YYYY-MM-DD') as day,
      (select count(*) from events e where e.name = 'page_view' and (e.created_at at time zone 'Asia/Kolkata')::date = d.day)::int as views,
      (select count(distinct coalesce(e.user_id, e.anon)) from events e where (e.created_at at time zone 'Asia/Kolkata')::date = d.day)::int as visitors,
      (select count(distinct p.user_id) from practice_log p where p.day = d.day)::int as active,
      (select count(*) from "user" u where (u.created_at at time zone 'Asia/Kolkata')::date = d.day)::int as signups,
      (select count(*) from practice_log p where p.skill = 'lesson' and p.seconds > 0 and p.day = d.day)::int as lessons
    from d order by d.day`);
  return rows.rows;
}

/** The most visited pages in the last `days` days. */
export async function topPages(days = 7) {
  const rows = await db.execute<{ path: string; views: number }>(sql`
    select path, count(*)::int as views from events
    where name = 'page_view' and path is not null and created_at > now() - make_interval(days => ${days})
    group by path order by views desc limit 12`);
  return rows.rows;
}

/** From sign-up to a first lesson: how many people make each step, among sign-ups in the last `days` days. */
export async function funnel(days = 30) {
  const [r] = (await db.execute<{ signed: number; onboarded: number; lesson: number; second_day: number }>(sql`
    with u as (select id, created_at from "user" where created_at > now() - make_interval(days => ${days}))
    select
      (select count(*) from u)::int as signed,
      (select count(*) from u join learners l on l.user_id = u.id)::int as onboarded,
      (select count(distinct u.id) from u join lesson_progress p on p.user_id = u.id)::int as lesson,
      (select count(distinct u.id) from u join practice_log p on p.user_id = u.id and p.day > (u.created_at at time zone 'Asia/Kolkata')::date)::int as second_day`)).rows;
  return r ?? { signed: 0, onboarded: 0, lesson: 0, second_day: 0 };
}
