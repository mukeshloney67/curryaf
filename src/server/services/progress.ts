/**
 * What the dashboard and the stats page show: streaks, quests, levels, badges, accuracy.
 * Everything is worked out from attempts and answers, so it can never drift out of date.
 */
import { and, eq, gte, sql } from "drizzle-orm";
import { JK_TOPICS, STATIC_TOPICS } from "@/data/sample";
import { db } from "../db";
import { attempts, exams } from "../db/schema";
import type { Student } from "../http";
import { addDays, daysBetween, istDay, istDayStart, istHour, istWeekday, weekStart } from "../time";
import { auraTotal, grantOnce, levelOf } from "./aura";
import { liveMock } from "./mocks";
import { leagueSnapshot, studentStandings } from "./league";

/* ── Active days and streaks ─────────────────────────────────────── */

/** IST days on which the student answered at least one question, oldest first. */
export async function activeDays(userId: string) {
  const rows = await db.execute<{ day: string }>(sql`
    select distinct to_char(aa.answered_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as day
    from attempt_answers aa join attempts a on a.id = aa.attempt_id
    where a.user_id = ${userId} order by 1`);
  return rows.rows.map((r) => r.day);
}

export function streaks(days: string[], today = istDay()) {
  const set = new Set(days);
  // The streak is still alive today until midnight, even before today's first answer.
  let cur = 0;
  for (let d = set.has(today) ? today : addDays(today, -1); set.has(d); d = addDays(d, -1)) cur++;
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of days) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return { current: cur, best: Math.max(best, cur) };
}

/* ── Quests ───────────────────────────────────────────────────────── */

export const QUEST_BONUS = { fix: 50, topic: 80 };
const FIX_TARGET = 5;
const TOPIC_TARGET = 10;

const topicName = (key: string) => {
  const [area, id] = key.split(":");
  const list = area === "static" ? STATIC_TOPICS : JK_TOPICS;
  const name = list.find((x) => x.id === id)?.name ?? key;
  return area === "jk" && !name.startsWith("J&K") ? `J&K ${name.toLowerCase()}` : name.toLowerCase();
};

/** Today's topic quest: the student's weakest topic, or a different J&K topic each day for newcomers. */
async function questTopic(userId: string, today: string) {
  const rows = await db.execute<{ key: string; acc: number; n: number }>(sql`
    select q.topic_key as key, avg(case when aa.correct then 1.0 else 0 end) as acc, count(*)::int as n
    from attempt_answers aa join attempts a on a.id = aa.attempt_id join questions q on q.id = aa.question_id
    where a.user_id = ${userId} and aa.pick is not null and aa.correct is not null and q.topic_key is not null
      and aa.answered_at >= ${istDayStart(addDays(today, -30))}
    group by 1 having count(*) >= 5 order by acc asc limit 1`);
  if (rows.rows[0]) return rows.rows[0].key;
  return `jk:${JK_TOPICS[daysBetween("2026-01-01", today) % JK_TOPICS.length].id}`;
}

async function questState(userId: string, today = istDay()) {
  const start = istDayStart(today);
  const key = await questTopic(userId, today);
  const [drop] = await db.select({ id: attempts.id }).from(attempts)
    .where(and(eq(attempts.userId, userId), eq(attempts.kind, "daily"), eq(attempts.ref, today), sql`${attempts.finishedAt} is not null`));
  const counts = await db.execute<{ fixed: number; topic: number }>(sql`
    select
      count(*) filter (where a.kind = 'mistakes' and aa.correct)::int as fixed,
      count(*) filter (where q.topic_key = ${key} and aa.pick is not null)::int as topic
    from attempt_answers aa join attempts a on a.id = aa.attempt_id join questions q on q.id = aa.question_id
    where a.user_id = ${userId} and aa.answered_at >= ${start}`);
  const c = counts.rows[0] ?? { fixed: 0, topic: 0 };
  return {
    key,
    list: [
      { id: "drop", label: "do the daily drop", reward: "+150", done: !!drop, progress: drop ? 1 : 0, of: 1 },
      { id: "fix", label: `fix ${FIX_TARGET} of your Ls`, reward: `+${QUEST_BONUS.fix}`, done: c.fixed >= FIX_TARGET, progress: Math.min(c.fixed, FIX_TARGET), of: FIX_TARGET },
      { id: "topic", label: `${TOPIC_TARGET} Qs of ${topicName(key)}`, reward: `+${QUEST_BONUS.topic}`, done: c.topic >= TOPIC_TARGET, progress: Math.min(c.topic, TOPIC_TARGET), of: TOPIC_TARGET, topic: key },
    ],
  };
}

/** Pays any quest bonus the student has just earned. Called whenever a quiz finishes. */
export async function checkQuests(userId: string) {
  const today = istDay();
  const { list } = await questState(userId, today);
  for (const q of list) {
    if (q.id !== "drop" && q.done) await grantOnce(userId, `quest:${q.id}:${today}`, QUEST_BONUS[q.id as "fix" | "topic"], `Quest: ${q.label}`);
  }
}

/* ── Badges ───────────────────────────────────────────────────────── */

async function badges(userId: string, best: number) {
  const rows = await db.execute<{ early: boolean; jk_n: number; jk_acc: number; speed: boolean }>(sql`
    select
      exists(select 1 from attempts where user_id = ${userId} and kind = 'daily' and finished_at is not null
        and extract(hour from started_at at time zone 'Asia/Kolkata') < 8) as early,
      (select count(*)::int from attempt_answers aa join attempts a on a.id = aa.attempt_id join questions q on q.id = aa.question_id
        where a.user_id = ${userId} and q.area = 'jk' and aa.correct is not null) as jk_n,
      coalesce((select avg(case when aa.correct then 1.0 else 0 end) from attempt_answers aa join attempts a on a.id = aa.attempt_id
        join questions q on q.id = aa.question_id where a.user_id = ${userId} and q.area = 'jk' and aa.correct is not null), 0) as jk_acc,
      exists(select 1 from attempts where user_id = ${userId} and kind = 'speed' and "right" >= 20) as speed`);
  const r = rows.rows[0];
  return [
    { id: "early", label: "early bird", earned: !!r?.early, how: "Finish a daily drop before 8 AM." },
    { id: "streak7", label: "7-day streak", earned: best >= 7, how: "Practise seven days in a row." },
    { id: "jk", label: "J&K nerd", earned: (r?.jk_n ?? 0) >= 50 && Number(r?.jk_acc) >= 0.8, how: "80% right across 50 J&K GK questions." },
    { id: "speed", label: "speedrunner", earned: !!r?.speed, how: "Get 20 right in one speed round." },
  ];
}

/* ── Dashboard ────────────────────────────────────────────────────── */

async function examCountdown(exam: string, today: string) {
  const [row] = await db.select().from(exams).where(eq(exams.name, exam));
  if (!row?.examDate) return { exam, days: null as number | null, date: null as string | null };
  return { exam, days: Math.max(0, daysBetween(today, row.examDate)), date: row.examDate };
}

/** Wrong answers from the last seven days not yet fixed, grouped by topic. */
async function recentLs(userId: string) {
  const rows = await db.execute<{ topic: string; n: number }>(sql`
    select q.topic, count(*)::int as n from (
      select distinct on (aa.question_id) aa.question_id, aa.correct, aa.answered_at
      from attempt_answers aa join attempts a on a.id = aa.attempt_id
      where a.user_id = ${userId} and aa.pick is not null and aa.correct is not null
      order by aa.question_id, aa.answered_at desc
    ) m join questions q on q.id = m.question_id
    where m.correct = false and m.answered_at >= ${new Date(Date.now() - 7 * 86400_000)}
    group by q.topic order by n desc, q.topic limit 3`);
  return rows.rows;
}

export async function dashboard(s: Student) {
  const today = istDay();
  const days = await activeDays(s.user.id);
  const streak = streaks(days, today);
  const monday = weekStart(today);
  const week = Array.from({ length: 7 }, (_, i) => days.includes(addDays(monday, i)));
  const total = await auraTotal(s.user.id);
  const [quests, badgeList, league, countdown, ls, live, [drop]] = await Promise.all([
    questState(s.user.id, today), badges(s.user.id, streak.best), leagueSnapshot(s.profile.district),
    examCountdown(s.profile.exam, today), recentLs(s.user.id), liveMock(s.user.id),
    db.select({ right: attempts.right, finished: attempts.finishedAt }).from(attempts)
      .where(and(eq(attempts.userId, s.user.id), eq(attempts.kind, "daily"), eq(attempts.ref, today))),
  ]);
  return {
    today, weekday: istWeekday(today), studyDay: days.length,
    aura: total, level: levelOf(total), streak, week,
    quests: quests.list, badges: badgeList, league, countdown, ls, live,
    /** Today's drop: not started, in progress, or done with a score. */
    drop: !drop ? ("new" as const) : drop.finished ? { right: drop.right } : ("started" as const),
  };
}

/* ── Stats page ───────────────────────────────────────────────────── */

const RANGE_DAYS = { "7d": 7, "14d": 14, "30d": 30 } as const;
export type Range = keyof typeof RANGE_DAYS;

const AREA_NAMES: Record<string, string> = { ca: "Current Affairs", static: "Static GK", jk: "J&K GK" };

export async function stats(s: Student) {
  const uid = s.user.id;
  const today = istDay();
  const from30 = addDays(today, -29);

  const [days, standing, drops, areaRows, heat, topicRows, hourRows, mockSkips] = await Promise.all([
    activeDays(uid),
    studentStandings(s.profile.district, uid),
    db.select({ day: attempts.ref, right: attempts.right, seconds: attempts.seconds, answered: sql<number>`${attempts.right} + ${attempts.wrong}` })
      .from(attempts).where(and(eq(attempts.userId, uid), eq(attempts.kind, "daily"), sql`${attempts.finishedAt} is not null`, gte(attempts.ref, from30))),
    db.execute<{ area: string; d: number; right: number; n: number }>(sql`
      select q.area, (current_date at time zone 'Asia/Kolkata')::date - (aa.answered_at at time zone 'Asia/Kolkata')::date as d,
        count(*) filter (where aa.correct)::int as right, count(*)::int as n
      from attempt_answers aa join attempts a on a.id = aa.attempt_id join questions q on q.id = aa.question_id
      where a.user_id = ${uid} and aa.correct is not null and aa.answered_at >= ${istDayStart(from30)} and q.area in ('jk','static','ca')
      group by 1, 2`),
    db.execute<{ day: string; n: number }>(sql`
      select to_char(aa.answered_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as day, count(*)::int as n
      from attempt_answers aa join attempts a on a.id = aa.attempt_id
      where a.user_id = ${uid} and aa.answered_at >= ${istDayStart(addDays(weekStart(today), -28))}
      group by 1`),
    db.execute<{ key: string | null; topic: string; area: string; recent_n: number; recent_right: number; old_n: number; old_right: number }>(sql`
      select q.topic_key as key, min(q.topic) as topic, min(q.area::text) as area,
        count(*) filter (where aa.answered_at >= ${istDayStart(from30)})::int as recent_n,
        count(*) filter (where aa.answered_at >= ${istDayStart(from30)} and aa.correct)::int as recent_right,
        count(*) filter (where aa.answered_at < ${istDayStart(from30)})::int as old_n,
        count(*) filter (where aa.answered_at < ${istDayStart(from30)} and aa.correct)::int as old_right
      from attempt_answers aa join attempts a on a.id = aa.attempt_id join questions q on q.id = aa.question_id
      where a.user_id = ${uid} and aa.correct is not null and aa.answered_at >= ${istDayStart(addDays(from30, -30))}
        and q.area in ('jk','static','ca')
      group by q.topic_key, case when q.topic_key is null then q.topic end`),
    db.execute<{ answered_at: string; correct: boolean }>(sql`
      select aa.answered_at, aa.correct from attempt_answers aa join attempts a on a.id = aa.attempt_id
      where a.user_id = ${uid} and aa.correct is not null and aa.answered_at >= ${istDayStart(from30)}`),
    db.execute<{ n: number }>(sql`
      select count(*)::int as n from attempt_answers aa join attempts a on a.id = aa.attempt_id
      where a.user_id = ${uid} and a.kind = 'mock' and aa.pick is null and a.finished_at >= ${istDayStart(today.slice(0, 8) + "01")}`),
  ]);

  const streak = streaks(days, today);
  const dropByDay = new Map(drops.map((d) => [d.day!, d]));
  const daily = Array.from({ length: 30 }, (_, i) => {
    const day = addDays(from30, i);
    return { day, score: dropByDay.get(day)?.right ?? null };
  });

  const accuracy = Object.entries(AREA_NAMES).map(([area, name]) => ({
    name,
    byRange: Object.fromEntries(Object.entries(RANGE_DAYS).map(([r, n]) => {
      const rows = areaRows.rows.filter((x) => x.area === area && x.d < n);
      const total = rows.reduce((a, x) => a + x.n, 0);
      return [r, total ? Math.round((rows.reduce((a, x) => a + x.right, 0) / total) * 100) : null];
    })) as Record<Range, number | null>,
  }));

  const firstMonday = addDays(weekStart(today), -28);
  const heatBy = new Map(heat.rows.map((h) => [h.day, h.n]));
  const heatmap = Array.from({ length: 5 }, (_, w) => ({
    week: addDays(firstMonday, w * 7),
    counts: Array.from({ length: 7 }, (_, d) => {
      const day = addDays(firstMonday, w * 7 + d);
      return day > today ? null : heatBy.get(day) ?? 0;
    }),
  }));

  const topics = topicRows.rows.filter((r) => r.recent_n > 0).map((r) => {
    const acc = Math.round((r.recent_right / r.recent_n) * 100);
    const old = r.old_n ? Math.round((r.old_right / r.old_n) * 100) : null;
    const diff = old === null ? null : acc - old;
    return {
      key: r.key,
      name: r.key ? topicLabel(r.key) : `CA: ${r.topic}`,
      subject: AREA_NAMES[r.area],
      attempted: r.recent_n,
      accuracy: acc,
      trend: diff === null ? "new" : diff === 0 ? "no change" : `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff)} pts`,
      status: acc >= 75 ? "strong" : acc >= 60 ? "okay" : "weak",
    };
  }).sort((a, b) => b.attempted - a.attempted);

  // Best two-hour window, among windows with enough answers to mean something.
  const windows = new Map<number, { n: number; right: number }>();
  for (const h of hourRows.rows) {
    const w = Math.floor(istHour(new Date(h.answered_at)) / 2) * 2;
    const c = windows.get(w) ?? { n: 0, right: 0 };
    c.n++;
    if (h.correct) c.right++;
    windows.set(w, c);
  }
  const peak = [...windows].filter(([, c]) => c.n >= 10).sort((a, b) => b[1].right / b[1].n - a[1].right / a[1].n)[0];
  const fmtHour = (h: number) => `${((h + 11) % 12) + 1}${h < 12 ? " AM" : " PM"}`;
  const timed = drops.filter((d) => d.seconds && d.answered > 0);
  const secPerQ = timed.length ? Math.round(timed.reduce((a, d) => a + d.seconds!, 0) / timed.reduce((a, d) => a + d.answered, 0)) : null;

  const mine = standing.rows.find((r) => r.me);
  return {
    today, daily, streak, accuracy, heatmap, topics,
    rank: mine ? { district: s.profile.district, rank: mine.rank, of: standing.total, move: mine.move } : null,
    totals: Object.fromEntries(Object.entries(RANGE_DAYS).map(([r, n]) => {
      const inRange = daily.slice(-n).filter((d) => d.score !== null);
      const answered = areaRows.rows.filter((x) => x.d < n).reduce((a, x) => a + x.n, 0);
      return [r, { drops: inRange.length, answered }];
    })) as Record<Range, { drops: number; answered: number }>,
    insights: {
      peak: peak ? { label: `${fmtHour(peak[0])}–${fmtHour((peak[0] + 2) % 24)}`, accuracy: Math.round((peak[1].right / peak[1].n) * 100) } : null,
      secPerQ,
      mockSkips: mockSkips.rows[0]?.n ?? 0,
    },
  };
}

export function topicLabel(key: string) {
  const [area, id] = key.split(":");
  const list = area === "static" ? STATIC_TOPICS : JK_TOPICS;
  const name = list.find((x) => x.id === id)?.name ?? key;
  return area === "jk" ? `J&K ${name}` : name;
}
