/**
 * Free and Plus: what each costs and allows. Prices come from environment variables (in rupees) so
 * they can change without a code change; until they're set, checkout stays closed.
 */
import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { memberships } from "./db/schema";
import { istDay } from "./time";

export type Product = "plus_month" | "plus_year";

const rupees = (...names: string[]) => {
  for (const name of names) {
    const n = Number(process.env[name]);
    if (Number.isFinite(n) && n > 0) return Math.round(n);
  }
  return null;
};

/** Prices in rupees, or null when not set yet. PRICE_PRO_* are the names from before Plus. */
export function prices(): Record<Product, number | null> {
  return { plus_month: rupees("PRICE_PLUS_MONTH", "PRICE_PRO_MONTH"), plus_year: rupees("PRICE_PLUS_YEAR", "PRICE_PRO_YEAR") };
}

/** How long each purchase lasts. Payments are one-off, so nothing renews by itself. */
export const DURATION_DAYS: Record<Product, number> = { plus_month: 30, plus_year: 365 };

/** Stored in the database under the names from before Plus. */
export const DB_PRODUCT = { plus_month: "pro_month", plus_year: "pro_year" } as const;

/** What the free plan allows. Shown on the pricing page and enforced by the server. */
export const FREE_LIMITS = {
  /** AI conversation sessions a day. */
  conversationsPerDay: 3,
  /** Revision cards a day. */
  reviewsPerDay: 10,
};

export type PlanInfo = {
  tier: "free" | "plus";
  billing?: "month" | "year";
  /** When this run of Plus started, e.g. "2026-12-03" (IST). */
  since?: string;
  /** The IST day it ends, counting time already bought on top. */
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

/** Plus if a paid membership is running now. Memberships from the exam product's Pro also count. */
export async function currentPlan(userId: string, at = new Date()): Promise<PlanInfo> {
  const rows = await db.select().from(memberships).where(and(eq(memberships.userId, userId), eq(memberships.tier, "pro")));
  const live = rows.find((r) => r.startsAt <= at && r.endsAt > at);
  if (!live) return FREE;
  const run = runOf(rows, live);
  return { tier: "plus", billing: live.billing === "year" ? "year" : "month", since: istDay(run.since), until: istDay(run.until) };
}

export const isPlus = (p: PlanInfo) => p.tier === "plus";
