/**
 * The District League. Seasons run eight weeks. Districts are ranked by average aura per
 * active student (anyone who earned aura this season), so small districts can win on effort.
 */
import { sql } from "drizzle-orm";
import { DISTRICTS } from "@/data/sample";
import { db } from "../db";
import { addDays, daysBetween, istDay, istDayStart, weekStart } from "../time";

export const SEASON_WEEKS = 8;
/** Season 1 starts on this Monday. */
const EPOCH = "2026-11-30";

const JAMMU = new Set(["Jammu", "Samba", "Kathua", "Udhampur", "Reasi", "Doda", "Kishtwar", "Ramban", "Rajouri", "Poonch"]);
export const divisionOf = (d: string): "jammu" | "kashmir" => (JAMMU.has(d) ? "jammu" : "kashmir");

export function seasonOf(day = istDay()) {
  const n = Math.max(0, Math.floor(daysBetween(EPOCH, day) / (SEASON_WEEKS * 7)));
  const start = addDays(EPOCH, n * SEASON_WEEKS * 7);
  const end = addDays(start, SEASON_WEEKS * 7);
  return { n: n + 1, start, end, weeks: SEASON_WEEKS, daysLeft: daysBetween(day, end) };
}

/** Each student's aura between two instants: answers plus bonuses. */
const perUser = (from: Date, to: Date) => sql`
  select user_id, sum(aura)::int as aura from (
    select user_id, aura from attempts where started_at >= ${from} and started_at < ${to}
    union all
    select user_id, amount as aura from aura_events where created_at >= ${from} and created_at < ${to}
  ) x group by user_id`;

type DistrictRow = { name: string; division: "jammu" | "kashmir"; aura: number; active: number; total: number };

async function districtTable(from: Date, to: Date): Promise<DistrictRow[]> {
  const rows = await db.execute<{ district: string; active: number; total: number }>(sql`
    select p.district, count(*) filter (where u.aura > 0)::int as active, coalesce(sum(greatest(u.aura, 0)), 0)::int as total
    from (${perUser(from, to)}) u join profiles p on p.user_id = u.user_id
    group by p.district`);
  const by = new Map(rows.rows.map((r) => [r.district, r]));
  return DISTRICTS.map((name) => {
    const r = by.get(name);
    const active = r?.active ?? 0;
    const total = r?.total ?? 0;
    return { name, division: divisionOf(name), active, total, aura: active ? Math.round(total / active) : 0 };
  }).sort((a, b) => b.aura - a.aura || b.active - a.active || a.name.localeCompare(b.name));
}

/** Districts, ranked, with how many places each moved since Monday. */
export async function districtStandings(day = istDay()) {
  const season = seasonOf(day);
  const from = istDayStart(season.start);
  const now = new Date();
  const monday = istDayStart(weekStart(day));
  const [current, before] = await Promise.all([districtTable(from, now), monday > from ? districtTable(from, monday) : Promise.resolve(null)]);
  const oldRank = new Map(before?.map((d, i) => [d.name, i + 1]) ?? []);
  return {
    season,
    rows: current.map((d, i) => ({ ...d, rank: i + 1, move: before ? oldRank.get(d.name)! - (i + 1) : 0 })),
  };
}

/** Students in one district, ranked by this season's aura, with their move since Monday. */
export async function studentStandings(district: string, meId: string, day = istDay()) {
  const season = seasonOf(day);
  const from = istDayStart(season.start);
  const monday = istDayStart(weekStart(day));
  const rows = await db.execute<{ user_id: string; name: string; exam: string; avatar: string; aura: number; before: number }>(sql`
    select p.user_id, u.name, p.exam, p.avatar, coalesce(n.aura, 0)::int as aura, coalesce(b.aura, 0)::int as before
    from profiles p join "user" u on u.id = p.user_id
    left join (${perUser(from, new Date())}) n on n.user_id = p.user_id
    left join (${perUser(from, monday > from ? monday : from)}) b on b.user_id = p.user_id
    where p.district = ${district} and (coalesce(n.aura, 0) > 0 or p.user_id = ${meId})
    order by aura desc, u.name asc`);
  const list = rows.rows;
  const beforeRank = new Map([...list].sort((a, b) => b.before - a.before).map((r, i) => [r.user_id, i + 1]));
  const ranked = list.map((r, i) => ({
    rank: i + 1, name: r.name, sub: r.exam, aura: r.aura, avatar: r.avatar,
    move: monday > from ? beforeRank.get(r.user_id)! - (i + 1) : 0, me: r.user_id === meId,
  }));
  const top = ranked.slice(0, 50);
  const mine = ranked.find((r) => r.me);
  return { season, rows: mine && !top.includes(mine) ? [...top, mine] : top, total: ranked.length };
}

/** The top three districts and where the student's district stands, for small league cards. */
export async function leagueSnapshot(district: string) {
  const { rows, season } = await districtStandings();
  const mine = rows.find((r) => r.name === district)!;
  const leader = rows[0];
  return {
    season: season.n,
    top3: rows.slice(0, 3).map((r) => ({ rank: r.rank, name: r.name, aura: r.aura })),
    mine: { rank: mine.rank, name: mine.name, aura: mine.aura, gap: Math.max(0, leader.aura - mine.aura) },
  };
}
