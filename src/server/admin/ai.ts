/** The admin's AI page: what's switched on, which models, and what it's costing. */
import { z } from "zod";
import { aiReady, aiSettings, callCostEstimate, dailySpend, MODELS, saveAISettings, spendByJob, spentThisMonth } from "../ai";
import type { Viewer } from "../http";
import { logAdmin } from "./log";

const tier = z.enum(["opus", "sonnet", "haiku"]);
export const aiInput = z.object({
  conversations: z.boolean(), feedback: z.boolean(), drafting: z.boolean(),
  chatModel: tier, feedbackModel: tier, draftModel: tier,
  pauseAtCap: z.boolean(), cap: z.number().int().min(0).max(1_000_000), warnAt: z.number().int().min(10).max(100),
});

export async function aiPage() {
  const [settings, spent, days, jobs, opus, sonnet, haiku] = await Promise.all([
    aiSettings(), spentThisMonth(), dailySpend(14), spendByJob(), callCostEstimate("opus"), callCostEstimate("sonnet"), callCostEstimate("haiku"),
  ]);
  return { connected: aiReady(), settings, spent, days, jobs, models: MODELS, perCall: { opus, sonnet, haiku } };
}

export async function saveAI(v: Viewer, input: z.infer<typeof aiInput>) {
  await saveAISettings(input);
  await logAdmin(v.user.id, `Changed AI settings (cap ₹${input.cap.toLocaleString("en-IN")})`, "warn");
  return aiPage();
}
