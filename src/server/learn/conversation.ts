/**
 * Conversation practice. With AI connected, Claude plays the partner: it replies in character, in
 * the scenario's accent, and coaches each reply. Without AI (or once the month's AI budget is
 * used up) the scenario's script plays the partner, and replies are compared with its suggested
 * answers. Either way, finishing a conversation earns aura and counts towards practice.
 */
import { and, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { ACCENTS, type AccentId } from "@/design/accents";
import type { Scenario } from "@/content/library";
import { similarity, splitWords } from "@/content/scoring";
import { aiReady, ask, capReached } from "../ai";
import { db } from "../db";
import { conversations, items, type ChatMessage, type ChatNote } from "../db/schema";
import { fail, type Learner } from "../http";
import { currentPlan, FREE_LIMITS, isPlus } from "../plans";
import { istDay, istDayStart } from "../time";
import { grantOnce } from "./aura";
import { checkBadges } from "./badges";
import { shape } from "./content";
import { logPractice } from "./activity";

const MAX_TURNS = 8;

async function scenarioOf(id: string) {
  const [row] = await db.select().from(items).where(and(eq(items.id, id), eq(items.type, "scenario"), eq(items.published, true)));
  if (!row) fail(404, "We can't find that conversation.", "not_found");
  return { row: row!, sc: shape(row!) as unknown as Scenario & { locked?: boolean } };
}

/** The scripted partner's next line and the suggested replies for the learner's next turn. */
function scripted(sc: Scenario, youTurns: number) {
  const yous = sc.turns.map((t, i) => ({ t, i })).filter((x) => x.t.from === "you");
  const turn = yous[youTurns];
  const nextThem = turn ? sc.turns.slice(turn.i + 1).find((t) => t.from === "them") : undefined;
  const after = yous[youTurns + 1];
  return { turn: turn?.t, reply: nextThem?.text ?? null, suggestions: after?.t.options?.map((o) => o.text) ?? [] };
}

const firstSuggestions = (sc: Scenario) => sc.turns.find((t) => t.from === "you")?.options?.map((o) => o.text) ?? [];

/** How close a reply is to a suggested answer, by shared words. */
function closeness(a: string, b: string) {
  const x = splitWords(a).plain.filter(Boolean);
  const y = splitWords(b).plain.filter(Boolean);
  if (!x.length || !y.length) return 0;
  const hits = x.filter((w) => y.some((v) => similarity(w, v) >= 0.8)).length;
  return (2 * hits) / (x.length + y.length);
}

function view(c: typeof conversations.$inferSelect, sc: Scenario, suggestions: string[]) {
  return {
    id: c.id, scenarioId: c.scenarioId, accent: c.accent, mode: c.mode as "ai" | "scripted",
    messages: c.messages, notes: c.notes, suggestions, done: !!c.finishedAt, goalMet: c.goalMet,
    partner: sc.partner, title: sc.title, goal: sc.goal, where: sc.where,
  };
}

export const startInput = z.object({ scenarioId: z.string().min(1).max(80) });

export async function startConversation(l: Learner, input: z.infer<typeof startInput>) {
  const userId = l.user.id;
  const { row, sc } = await scenarioOf(input.scenarioId);
  const plan = await currentPlan(userId);
  if (row.plus && !isPlus(plan)) fail(402, "This conversation is for Plus members.", "plus_needed");
  if (!isPlus(plan)) {
    const today = await db.$count(conversations, and(eq(conversations.userId, userId), gte(conversations.startedAt, istDayStart(istDay()))));
    if (today >= FREE_LIMITS.conversationsPerDay) fail(402, `That's today's ${FREE_LIMITS.conversationsPerDay} free conversations. Plus has no limit.`, "plus_needed");
  }
  const ai = aiReady() && !(await capReached());
  if (!ai && !sc.turns.some((t) => t.from === "you" && t.options?.length)) fail(503, "This conversation needs AI, which isn't connected yet.", "ai_off");
  const opener = sc.turns.find((t) => t.from === "them")?.text ?? `Hi! I'm ${sc.partner.name}.`;
  const [c] = await db.insert(conversations).values({
    userId, scenarioId: row.id, accent: row.accent ?? "uk", mode: ai ? "ai" : "scripted",
    messages: [{ from: "them", text: opener, at: new Date().toISOString() }],
  }).returning();
  return view(c, sc, firstSuggestions(sc));
}

const aiReply = z.object({
  reply: z.string().describe("The partner's next line, in character. One or two short sentences."),
  note: z.object({
    tone: z.enum(["good", "tip"]).describe("good if the learner's reply was natural and correct, tip if it could be better"),
    text: z.string().describe("One short coaching note on the learner's last reply, in plain English."),
    better: z.string().optional().describe("A more natural way a local would say it, only when tone is tip."),
  }),
  suggestions: z.array(z.string()).max(3).describe("Up to three short replies the learner could say next."),
  done: z.boolean().describe("True when the conversation has reached a natural end."),
  goalMet: z.boolean().describe("True once the learner has achieved the scenario's goal."),
});

function systemPrompt(sc: Scenario, accent: AccentId, level: string) {
  const a = ACCENTS[accent];
  return [
    `You are ${sc.partner.name}, a ${sc.partner.role.toLowerCase()}. Setting: ${sc.where}.`,
    `Speak natural, everyday ${a.long} the way a local would, with typical expressions, but keep it easy to follow for a learner whose level is "${level}".`,
    `The learner's goal in this conversation: ${sc.goal}`,
    "Stay in character and keep every reply to one or two short sentences. Never mention that you are an AI or a language exercise.",
    `After each learner message, also give one short coaching note on their English: word choice, grammar, politeness, or how a local in ${a.long.replace(" English", "")} would say it. Be warm and specific.`,
    "Suggest up to three short, natural replies the learner could say next.",
    `End the conversation naturally (done = true) once the goal is reached or after about ${MAX_TURNS - 2} learner turns.`,
  ].join("\n");
}

export const turnInput = z.object({ text: z.string().trim().min(1, "Say or type something first.").max(400), spoken: z.boolean().optional() });

export async function takeTurn(l: Learner, id: string, input: z.infer<typeof turnInput>) {
  const userId = l.user.id;
  const [c] = await db.select().from(conversations).where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
  if (!c) fail(404, "We can't find that conversation.", "not_found");
  if (c!.finishedAt) fail(409, "This conversation has finished.", "finished");
  const { sc } = await scenarioOf(c!.scenarioId);
  const now = new Date().toISOString();
  const messages: ChatMessage[] = [...c!.messages, { from: "you", text: input.text, at: now }];
  const youTurns = c!.messages.filter((m) => m.from === "you").length;
  let reply: string | null;
  let note: ChatNote;
  let suggestions: string[];
  let done: boolean;
  let goalMet = c!.goalMet;

  if (c!.mode === "ai" && aiReady() && !(await capReached())) {
    const history = messages.map((m) => ({ role: m.from === "them" ? ("assistant" as const) : ("user" as const), content: m.text }));
    const out = await ask({
      job: "conversation", tier: "haiku", userId, system: systemPrompt(sc, c!.accent, l.learner.level),
      messages: history, schema: aiReply, maxOutputTokens: 600,
    });
    reply = out.reply;
    note = { turn: youTurns, tone: out.note.tone, text: out.note.text, better: out.note.better };
    suggestions = out.suggestions;
    done = out.done || youTurns + 1 >= MAX_TURNS;
    goalMet = goalMet || out.goalMet;
  } else {
    const s = scripted(sc, youTurns);
    const options = s.turn?.options ?? [];
    const best = options.map((o) => ({ o, c: closeness(input.text, o.text) })).sort((a, b) => b.c - a.c)[0];
    const top = options.find((o) => o.best) ?? options[0];
    if (best && best.c >= 0.6) note = { turn: youTurns, tone: best.o.best ? "good" : "tip", text: best.o.note ?? "Nice.", better: best.o.best ? undefined : top?.text };
    else note = { turn: youTurns, tone: "tip", text: "That works. Here's how a local might put it.", better: top?.text };
    reply = s.reply;
    suggestions = s.suggestions;
    done = !s.reply || !s.suggestions.length;
    goalMet = goalMet || done;
  }
  if (reply) messages.push({ from: "them", text: reply, at: new Date().toISOString() });
  const notes = [...c!.notes, note];
  await db.update(conversations).set({ messages, notes, goalMet }).where(eq(conversations.id, id));
  return { messages, note, suggestions: done ? [] : suggestions, done, goalMet };
}

export async function finishConversation(l: Learner, id: string) {
  const userId = l.user.id;
  const [c] = await db.select().from(conversations).where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
  if (!c) fail(404, "We can't find that conversation.", "not_found");
  const turns = c!.messages.filter((m) => m.from === "you").length;
  if (!c!.finishedAt) {
    await db.update(conversations).set({ finishedAt: new Date() }).where(eq(conversations.id, id));
    const seconds = Math.min(900, (Date.now() - c!.startedAt.getTime()) / 1000);
    await logPractice(userId, { skill: "conversation", accent: c!.accent, seconds, correct: c!.notes.filter((n) => n.tone === "good").length, total: c!.notes.length, ref: c!.scenarioId });
  }
  const aura = turns >= 2 && (await grantOnce(userId, `conversation:${id}`, 35, "Conversation")) ? 35 : 0;
  const badges = await checkBadges(userId);
  return { turns, notes: c!.notes, goalMet: c!.goalMet, aura, badges };
}

/** How many conversations the learner can still start today on the free plan (null on Plus). */
export async function conversationsLeft(userId: string) {
  const plan = await currentPlan(userId);
  if (isPlus(plan)) return null;
  const today = await db.$count(conversations, and(eq(conversations.userId, userId), gte(conversations.startedAt, istDayStart(istDay()))));
  return Math.max(0, FREE_LIMITS.conversationsPerDay - today);
}

