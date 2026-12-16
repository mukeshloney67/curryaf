/**
 * The weekly league. Learners join a group of up to 20 in their tier the first time they earn aura
 * in a week (Monday to Sunday, IST). Next week, the top three of each group move up a tier and the
 * bottom two move down. Learners who switch off "Show me in leagues" still play, but others don't
 * see them.
 */
import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { LEAGUES } from "@/content/curriculum";
import { db } from "../db";
import { auraEvents, leagueMembers, learners, user } from "../db/schema";
import { addDays, istDay, istDayStart, weekStart } from "../time";
import { notify } from "./notify";

export const GROUP_SIZE = 20;
export const PROMOTE = 3;
export const DEMOTE = 2;
const TOP = LEAGUES.length - 1;

export const thisWeek = () => weekStart(istDay());

type Member = typeof leagueMembers.$inferSelect;

/** Everyone in a group with their aura for that week, highest first. */
async function groupRanking(week: string, tier: number, groupNo: number) {
  const from = istDayStart(week);
  const to = istDayStart(addDays(week, 7));
  const members = await db.select().from(leagueMembers)
    .where(and(eq(leagueMembers.week, week), eq(leagueMembers.tier, tier), eq(leagueMembers.groupNo, groupNo)));
  if (!members.length) return [];
  const ids = members.map((m) => m.userId);
  const sums = await db.select({ userId: auraEvents.userId, aura: sql<number>`coalesce(sum(${auraEvents.amount}), 0)::int` }).from(auraEvents)
    .where(and(inArray(auraEvents.userId, ids), gte(auraEvents.createdAt, from), lt(auraEvents.createdAt, to)))
    .groupBy(auraEvents.userId);
  const by = new Map(sums.map((s) => [s.userId, s.aura]));
  return members
    .map((m) => ({ ...m, aura: by.get(m.userId) ?? 0 }))
    .sort((a, b) => b.aura - a.aura || a.createdAt.getTime() - b.createdAt.getTime());
}

/** The tier a learner starts this week in, from where they finished last time. */
async function startingTier(userId: string, week: string) {
  const [prev] = await db.select().from(leagueMembers).where(and(eq(leagueMembers.userId, userId), lt(leagueMembers.week, week)))
    .orderBy(sql`${leagueMembers.week} desc`).limit(1);
  if (!prev) return { tier: 0, moved: 0 };
  // Only last week's result moves you; after a break you come back where you were.
  if (prev.week !== addDays(week, -7)) return { tier: prev.tier, moved: 0 };
  const ranking = await groupRanking(prev.week, prev.tier, prev.groupNo);
  const rank = ranking.findIndex((r) => r.userId === userId) + 1;
  const me = ranking[rank - 1];
  if (me && me.aura > 0 && rank <= PROMOTE && prev.tier < TOP) return { tier: prev.tier + 1, moved: 1 };
  if (ranking.length >= 8 && rank > ranking.length - DEMOTE && prev.tier > 0) return { tier: prev.tier - 1, moved: -1 };
  return { tier: prev.tier, moved: 0 };
}

/** Puts the learner in a group for this week, if they aren't in one yet. */
export async function joinLeague(userId: string): Promise<Member> {
  const week = thisWeek();
  const [have] = await db.select().from(leagueMembers).where(and(eq(leagueMembers.week, week), eq(leagueMembers.userId, userId)));
  if (have) return have;
  const { tier, moved } = await startingTier(userId, week);
  const row = await db.transaction(async (tx) => {
    // One join at a time per tier, so groups never overfill.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`league:${week}:${tier}`}))`);
    const [again] = await tx.select().from(leagueMembers).where(and(eq(leagueMembers.week, week), eq(leagueMembers.userId, userId)));
    if (again) return again;
    const groups = await tx.select({ groupNo: leagueMembers.groupNo, n: sql<number>`count(*)::int` }).from(leagueMembers)
      .where(and(eq(leagueMembers.week, week), eq(leagueMembers.tier, tier))).groupBy(leagueMembers.groupNo).orderBy(leagueMembers.groupNo);
    const open = groups.find((g) => g.n < GROUP_SIZE);
    const groupNo = open ? open.groupNo : (groups.at(-1)?.groupNo ?? 0) + 1;
    const [inserted] = await tx.insert(leagueMembers).values({ week, userId, tier, groupNo }).onConflictDoNothing().returning();
    return inserted ?? (await tx.select().from(leagueMembers).where(and(eq(leagueMembers.week, week), eq(leagueMembers.userId, userId))))[0];
  });
  if (moved > 0) await notify(userId, `league:${week}`, { kind: "league", title: `You moved up to ${LEAGUES[tier]}`, body: "Top three last week. New league, new rivals.", href: "/leaderboard", icon: "trophy", tone: "aura" });
  if (moved < 0) await notify(userId, `league:${week}`, { kind: "league", title: `New week in ${LEAGUES[tier]}`, body: "You dropped a league. A few lessons this week puts you back on top.", href: "/leaderboard", icon: "trophy", tone: "flame" });
  return row;
}

const COLORS = ["#2D4EF5", "#DA3224", "#E0A300", "#7C5CFF", "#1E8466", "#FF6A1A", "#14238F", "#861A10", "#4A2DC4", "#6B4800"];

/** The learner's group this week, as the league page shows it. */
export async function leagueView(userId: string) {
  const week = thisWeek();
  const endsAt = istDayStart(addDays(week, 7)).toISOString();
  const [me] = await db.select().from(leagueMembers).where(and(eq(leagueMembers.week, week), eq(leagueMembers.userId, userId)));
  if (!me) {
    const { tier } = await startingTier(userId, week);
    return { joined: false as const, week, endsAt, tier, tierName: LEAGUES[tier], rows: [], promote: PROMOTE, demote: DEMOTE, size: 0 };
  }
  const ranking = await groupRanking(week, me.tier, me.groupNo);
  const people = await db.select({ userId: learners.userId, handle: learners.handle, avatar: learners.avatar, accent: learners.accent, prefs: learners.prefs, name: user.name })
    .from(learners).innerJoin(user, eq(user.id, learners.userId)).where(inArray(learners.userId, ranking.map((r) => r.userId)));
  const by = new Map(people.map((p) => [p.userId, p]));
  const rows = ranking
    .map((r, i) => ({ r, i, p: by.get(r.userId) }))
    .filter(({ r, p }) => r.userId === userId || (p && p.prefs.leaderboard !== false))
    .map(({ r, i, p }) => ({
      rank: i + 1,
      name: (p?.name || p?.handle || "Learner").split(" ")[0],
      handle: p?.handle ?? "",
      aura: r.aura,
      accent: p?.accent ?? "uk",
      color: p?.avatar ?? COLORS[i % COLORS.length],
      you: r.userId === userId,
    }));
  return { joined: true as const, week, endsAt, tier: me.tier, tierName: LEAGUES[me.tier], rows, promote: PROMOTE, demote: DEMOTE, size: ranking.length };
}
