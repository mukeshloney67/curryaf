/**
 * What each plan includes, worded from the limits the server enforces (src/server/plans.ts and the
 * AI settings), so the pricing and checkout pages can't promise more or less than the app gives.
 */
import type { PublicInfo } from "@/lib/types";

type Info = Pick<PublicInfo, "freeLimits" | "packDays" | "ai">;

/** Used for the moment before the server answers. Same numbers as the server's defaults. */
const FALLBACK: Info = { freeLimits: { practiceSetsPerDay: 10, fullMocksPerMonth: 1, mistakesDays: 7 }, packDays: 182, ai: { on: false, free: 0, pro: 0 } };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const packMonths = (days: number) => Math.max(1, Math.round(days / 30.4));

export function planFeatures(info?: Info | null) {
  const { freeLimits: l, packDays, ai } = info ?? FALLBACK;
  const moreAI = ai.on && ai.pro > ai.free;
  return {
    free: [
      "Daily drop with explanations",
      "District League",
      `${plural(l.practiceSetsPerDay, "practice set")} a day`,
      `${plural(l.fullMocksPerMonth, "full mock")} a month, plus the Sunday live mock with a reserved seat`,
      "Stats, streaks and weak spot mocks",
    ],
    pro: [
      "Every full mock, plus the Sunday live mock without booking",
      "The full PYQ library",
      "Unlimited practice sets",
      `Fix my mistakes from all time, not just the last ${l.mistakesDays} days`,
      "Monthly current affairs PDF",
      ...(moreAI ? [`${ai.pro} fresh AI weak spot mocks a day`] : []),
    ],
    pack: [
      "Every mock in one exam's series",
      "That exam's past papers, timed",
      "Unlimited practice sets",
      ...(moreAI ? [`${ai.pro} fresh AI weak spot mocks a day`] : []),
      `Valid for ${plural(packMonths(packDays), "month")}`,
      "Great right after a notification drops",
    ],
  };
}

export function planCompare(info?: Info | null): [feature: string, free: string, pro: string, pack: string][] {
  const { freeLimits: l, packDays, ai } = info ?? FALLBACK;
  return [
    ["Daily drop (15 Qs)", "✓", "✓", "✓"],
    ["J&K GK and Static GK practice", `${plural(l.practiceSetsPerDay, "set")} a day`, "unlimited", "unlimited"],
    ["District League", "✓", "✓", "✓"],
    ["Full-length mocks", `${l.fullMocksPerMonth} a month`, "all", "your exam's series"],
    ["Sunday live mock", "with a reserved seat", "✓", "✓"],
    ["PYQ library", "sample papers", "full", "your exam"],
    ["Fix my mistakes", `last ${l.mistakesDays} days`, "all time", "all time"],
    ["Monthly current affairs PDF", "—", "✓", "—"],
    ["Stats and weak spot mocks", "✓", "✓", "✓"],
    ...(ai.on ? [["Fresh AI weak spot mocks", `${ai.free} a day`, `${ai.pro} a day`, `${ai.pro} a day`] as [string, string, string, string]] : []),
    ["How long it lasts", "always free", "1 month or 1 year", plural(packMonths(packDays), "month")],
  ];
}

export const PRICING_FAQ: [q: string, a: string][] = [
  ["Is the free plan actually free?", "Yes. The daily drop, the district league and a set amount of practice every day are free, with no card needed. Pro unlocks the extras."],
  ["Does it renew by itself?", "No. You pay once for a month, a year or an exam pack, and it simply ends after that. Nothing to cancel, no surprise charges."],
  ["Can I pay with UPI?", "Yes. UPI, debit and credit cards and net banking all work, through Razorpay's secure checkout. CurryAF never sees your card or UPI PIN."],
  ["Does it follow the latest JKSSB pattern?", "Mocks are built on the pattern in the latest official notification for each post. When JKSSB changes it, we update the mocks."],
  ["My network is bad. Will it still work?", "The site is built to stay light on 2G, and lite mode in your profile switches off the animations. In a mock, your answers are kept and sent again as soon as the connection is back."],
  ["Is CurryAF official or linked to JKSSB?", "No. CurryAF is an independent practice platform made in J&K. Always check exam dates and rules on the official JKSSB website."],
];
