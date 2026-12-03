/**
 * What each plan costs and allows. Prices come from environment variables (in rupees) so they
 * can change without a code change; until they're set, checkout stays closed.
 */
import { eq } from "drizzle-orm";
import { db } from "./db";
import { memberships } from "./db/schema";
import { istDay } from "./time";

export type Product = "pro_month" | "pro_year" | "pack";

const rupees = (name: string) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

/** Prices in rupees, or null when not set yet. */
export function prices() {
  return { pro_month: rupees("PRICE_PRO_MONTH"), pro_year: rupees("PRICE_PRO_YEAR"), pack: rupees("PRICE_PACK") } as Record<Product, number | null>;
}

/** How long each purchase lasts. A pack runs until the exam, which we take as six months. */
export const DURATION_DAYS: Record<Product, number> = { pro_month: 30, pro_year: 365, pack: 182 };

/** What the free plan allows. Shown on the pricing page and enforced by the server. */
export const FREE_LIMITS = {
  practiceSetsPerDay: 10,
  fullMocksPerMonth: 1,
  /** Fix-my-mistakes only reaches back this far on the free plan. */
  mistakesDays: 7,
};

export type PlanInfo = {
  tier: "free" | "pro" | "pack";
  billing?: "month" | "year" | "exam";
  /** For a pack plan, its exam (the pack that runs longest, when there are several). */
  exam?: string;
  /** Every exam pack running now and the IST day each ends, longest first. Students can hold packs for several exams. */
  packs?: { exam: string; until: string }[];
  /** When this run of the plan started, e.g. "2026-12-03" (IST). */
  since?: string;
  /** The IST day it ends, counting time already bought on top. Payments are one-off, so nothing renews by itself. */
  until?: string;
};

export const FREE: PlanInfo = { tier: "free" };

type MembershipRow = typeof memberships.$inferSelect;

/** One run of a plan: back-to-back purchases join up, so a second month shows as one longer run. */
function runOf(rows: MembershipRow[], from: MembershipRow) {
  let since = from.startsAt;
  let until = from.endsAt;
  for (let grew = true; grew; ) {
    grew = false;
    for (const r of rows) {
      if (r.startsAt <= until && r.endsAt > until) [until, grew] = [r.endsAt, true];
      if (r.endsAt >= since && r.startsAt < since) [since, grew] = [r.startsAt, true];
    }
  }
  return { since, until };
}

/** The best plan running right now: Pro beats exam packs. */
export async function currentPlan(userId: string, at = new Date()): Promise<PlanInfo> {
  const rows = await db.select().from(memberships).where(eq(memberships.userId, userId));
  const live = (r: MembershipRow) => r.startsAt <= at && r.endsAt > at;
  const packRows = (exam: string) => rows.filter((r) => r.tier === "pack" && r.exam === exam);
  const packs = [...new Set(rows.filter((r) => r.tier === "pack" && r.exam && live(r)).map((r) => r.exam!))]
    .map((exam) => ({ exam, ...runOf(packRows(exam), packRows(exam).find(live)!) }))
    .sort((a, b) => b.until.getTime() - a.until.getTime());
  const packList = packs.length ? { packs: packs.map((p) => ({ exam: p.exam, until: istDay(p.until) })) } : {};

  const pro = rows.find((r) => r.tier === "pro" && live(r));
  if (pro) {
    const run = runOf(rows.filter((r) => r.tier === "pro"), pro);
    return { tier: "pro", billing: pro.billing as PlanInfo["billing"], since: istDay(run.since), until: istDay(run.until), ...packList };
  }
  const first = packs[0];
  if (!first) return FREE;
  return { tier: "pack", billing: "exam", exam: first.exam, since: istDay(first.since), until: istDay(first.until), ...packList };
}

/** Whether a plan opens a Pro mock for `exam` ("Any" for mocks open to every exam). */
export const unlocks = (p: PlanInfo, exam: string) =>
  p.tier === "pro" || (p.tier === "pack" && (exam === "Any" || !!p.packs?.some((x) => x.exam === exam)));
