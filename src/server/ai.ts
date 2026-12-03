/**
 * Every AI call goes through here: Claude models through Vercel AI Gateway, the admin's
 * settings, the monthly spend cap, and one ai_usage row per call for the spend meter.
 */
import { gateway, generateText, Output, type ModelMessage } from "ai";
import { eq, gte, sql } from "drizzle-orm";
import type { z } from "zod";
import { db } from "./db";
import { aiUsage, settings } from "./db/schema";
import { fail } from "./http";
import { istDay, istDayStart } from "./time";

export type Tier = "opus" | "sonnet" | "haiku";

/** Model ids on AI Gateway. Override with env vars when newer models come out. */
export const MODELS: Record<Tier, string> = {
  opus: process.env.AI_MODEL_OPUS ?? "anthropic/claude-opus-5.5",
  sonnet: process.env.AI_MODEL_SONNET ?? "anthropic/claude-sonnet-5.5",
  haiku: process.env.AI_MODEL_HAIKU ?? "anthropic/claude-haiku-5.5",
};

/** USD per token, used when the gateway's price list can't be fetched. */
const FALLBACK_PRICE: Record<string, { input: number; output: number }> = {
  "anthropic/claude-opus-5.5": { input: 4e-6, output: 2e-5 },
  "anthropic/claude-sonnet-5.5": { input: 2e-6, output: 1e-5 },
  "anthropic/claude-haiku-5.5": { input: 1e-7, output: 5e-7 },
};

const USD_INR = Number(process.env.USD_INR) || 88;

/** On Vercel the gateway signs in with the deployment's OIDC token; elsewhere it needs a key. */
export const aiReady = () => !!(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL);

/* ── Settings ─────────────────────────────────────────────────────── */

export type AISettings = {
  /** Percent of a weak-spot mock taken straight from the bank. */
  mix: number;
  model: Tier;
  /** Weak-spot mocks per day. */
  free: number;
  pro: number;
  maxQs: number;
  /** A second, cheaper model checks every AI answer. */
  checker: boolean;
  /** Hold AI questions that disagree with the bank, or have no source, for review. */
  hold: boolean;
  /** Skip AI questions that repeat one already in the bank. */
  dupes: boolean;
  /** At the cap: stop AI questions (mocks use the bank only) instead of carrying on. */
  pauseAtCap: boolean;
  /** Monthly cap in rupees, and the percent at which the admin is warned. */
  cap: number;
  warnAt: number;
};

export const DEFAULT_SETTINGS: AISettings = {
  mix: 50, model: "opus", free: 2, pro: 20, maxQs: 60, checker: true, hold: true, dupes: true, pauseAtCap: true, cap: 15000, warnAt: 80,
};

export async function aiSettings(): Promise<AISettings> {
  const [row] = await db.select().from(settings).where(eq(settings.key, "ai"));
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<AISettings>) ?? {}) };
}

export async function saveAISettings(next: AISettings) {
  await db.insert(settings).values({ key: "ai", value: next })
    .onConflictDoUpdate({ target: settings.key, set: { value: next, updatedAt: new Date() } });
  return next;
}

/* ── Spend ────────────────────────────────────────────────────────── */

const monthStart = () => istDayStart(`${istDay().slice(0, 7)}-01`);

export async function spentThisMonth() {
  const [r] = await db.select({ n: sql<number>`coalesce(sum(${aiUsage.cost}), 0)::float` }).from(aiUsage).where(gte(aiUsage.createdAt, monthStart()));
  return Math.round(r?.n ?? 0);
}

/** Rupees spent on each of the last `days` IST days, oldest first. */
export async function dailySpend(days = 14) {
  const from = istDayStart(new Date(Date.now() - (days - 1) * 86400_000).toISOString().slice(0, 10));
  const rows = await db.execute<{ day: string; n: number }>(sql`
    select to_char(created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as day, sum(cost)::float as n
    from ai_usage where created_at >= ${from} group by 1`);
  const by = new Map(rows.rows.map((r) => [r.day, Math.round(r.n)]));
  return Array.from({ length: days }, (_, i) => {
    const day = istDay(new Date(Date.now() - (days - 1 - i) * 86400_000));
    return { day, rupees: by.get(day) ?? 0 };
  });
}

export async function capReached(s?: AISettings) {
  const cfg = s ?? (await aiSettings());
  return cfg.pauseAtCap && (await spentThisMonth()) >= cfg.cap;
}

let priceCache: { at: number; map: Map<string, { input: number; output: number }> } | null = null;

async function priceOf(model: string) {
  if (!priceCache || Date.now() - priceCache.at > 6 * 3600_000) {
    try {
      const list = await gateway.getAvailableModels();
      const map = new Map<string, { input: number; output: number }>();
      for (const m of list.models) {
        if (m.pricing) map.set(m.id, { input: Number(m.pricing.input), output: Number(m.pricing.output) });
      }
      priceCache = { at: Date.now(), map };
    } catch {
      priceCache = { at: Date.now() - 5 * 3600_000, map: new Map() };
    }
  }
  return priceCache.map.get(model) ?? FALLBACK_PRICE[model] ?? FALLBACK_PRICE[MODELS.opus];
}

/**
 * Rough rupee cost of one 20-question AI mock with this writer: the writing call plus the
 * answer check (Sonnet, or Haiku when Haiku writes). Token counts are typical for our prompts.
 */
export async function mockCostEstimate(tier: Tier) {
  const writer = await priceOf(MODELS[tier]);
  const checker = await priceOf(MODELS[tier === "haiku" ? "haiku" : "sonnet"]);
  const usd = 9_000 * writer.input + 8_000 * writer.output + 6_000 * checker.input + 1_500 * checker.output;
  return Math.round(usd * USD_INR * 100) / 100;
}

/* ── Calling a model ──────────────────────────────────────────────── */

type Call<T> = {
  job: string;
  tier: Tier;
  userId?: string | null;
  system: string;
  messages: ModelMessage[];
  schema: z.ZodType<T>;
  /** Skip the cap check (the admin's own one-off tools still respect it). */
  ignoreCap?: boolean;
  maxOutputTokens?: number;
};

/** One structured call. Records what it cost, even when it fails. */
export async function ask<T>(c: Call<T>): Promise<T> {
  if (!aiReady()) fail(503, "AI isn't connected yet. Add an AI Gateway key.", "ai_off");
  if (!c.ignoreCap && (await capReached())) fail(503, "This month's AI budget is used up.", "ai_capped");
  const model = MODELS[c.tier];
  let inputTokens = 0;
  let outputTokens = 0;
  let ok = false;
  try {
    const result = await generateText({
      model,
      system: c.system,
      messages: c.messages,
      output: Output.object({ schema: c.schema }),
      maxOutputTokens: c.maxOutputTokens,
    });
    inputTokens = result.totalUsage.inputTokens ?? 0;
    outputTokens = result.totalUsage.outputTokens ?? 0;
    ok = true;
    return result.output as T;
  } catch (e) {
    console.error(`AI job ${c.job} failed`, e instanceof Error ? e.message : e);
    return fail(502, "The AI didn't give a usable answer. Try again.", "ai_failed");
  } finally {
    const p = await priceOf(model);
    const cost = (inputTokens * p.input + outputTokens * p.output) * USD_INR;
    await db.insert(aiUsage).values({ job: c.job, model, inputTokens, outputTokens, cost, ok, userId: c.userId ?? null }).catch(() => undefined);
  }
}
