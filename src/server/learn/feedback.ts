/**
 * Feedback on free talk (the speaking challenge): clarity, pace and how natural it sounds, plus
 * swaps that would make it sound more local. Claude writes it when AI is connected; otherwise a
 * simple check of pace and filler words, and swaps from the word library.
 */
import { z } from "zod";
import { ACCENTS, type AccentId } from "@/design/accents";
import { aiReady, ask, capReached } from "../ai";
import type { Learner } from "../http";
import { logPractice } from "./activity";
import { contentBundle } from "./content";

export const feedbackInput = z.object({
  accent: z.enum(["au", "uk", "us"]),
  prompt: z.string().trim().min(1).max(300),
  transcript: z.string().trim().max(2000),
  seconds: z.number().min(1).max(300),
  confidence: z.number().min(0).max(1).optional(),
});

const result = z.object({
  clarity: z.number().min(0).max(1).describe("How easy it was to follow, 0–1."),
  pace: z.number().min(0).max(1).describe("How comfortable the speed was, 0–1 (1 is a natural pace)."),
  natural: z.number().min(0).max(1).describe("How natural and idiomatic it sounded, 0–1."),
  summary: z.string().describe("Two short sentences of encouragement and one thing to try next."),
  swaps: z.array(z.object({ from: z.string(), to: z.string(), why: z.string() })).max(4).describe("Phrases the learner used, and how a local would say them."),
});

export type Feedback = z.infer<typeof result> & { by: "ai" | "basic" };

/** Everyday words and the accent's more local way of saying them, for the basic check. */
const LOCAL: Record<AccentId, [RegExp, string, string][]> = {
  uk: [[/\bvery tired\b|\btired\b/i, "knackered", "'Knackered' is the everyday British word for exhausted."], [/\bvery good\b|\bgreat\b/i, "brilliant", "Brits say 'brilliant' for anything good."], [/\bthank you\b|\bthanks\b/i, "cheers", "'Cheers' is a casual thanks."], [/\bapartment\b/i, "flat", "In the UK it's a 'flat'."], [/\bvacation\b/i, "holiday", "British English says 'holiday'."]],
  us: [[/\bvery tired\b|\btired\b/i, "beat", "'I'm beat' is a casual American way to say tired."], [/\bvery good\b|\bgreat\b/i, "awesome", "'Awesome' is the classic American reaction."], [/\bflat\b/i, "apartment", "Americans say 'apartment'."], [/\bholiday\b/i, "vacation", "Americans go on 'vacation'."], [/\byes, i will come\b|\bi will come\b/i, "I'm down", "'I'm down' means you're in."]],
  au: [[/\bafternoon\b/i, "arvo", "'Arvo' is how Aussies say afternoon."], [/\bno problem\b/i, "no worries", "'No worries' is the Aussie default."], [/\bfriend\b/i, "mate", "Everyone's a 'mate' in Australia."], [/\bbreakfast\b/i, "brekkie", "Breakfast becomes 'brekkie'."], [/\bvery happy\b|\bexcited\b/i, "stoked", "'Stoked' means really happy."]],
};

const FILLERS = /\b(um+|uh+|erm+|like|you know|basically|actually)\b/gi;

function basic(input: z.infer<typeof feedbackInput>): Feedback {
  const words = input.transcript.split(/\s+/).filter(Boolean);
  const wpm = (words.length / input.seconds) * 60;
  // Natural conversational English runs at roughly 120–160 words a minute.
  const pace = wpm === 0 ? 0 : wpm < 120 ? Math.max(0.3, wpm / 120) : wpm > 170 ? Math.max(0.4, 1 - (wpm - 170) / 120) : 1;
  const fillers = (input.transcript.match(FILLERS) ?? []).length;
  const clarity = Math.max(0.3, Math.min(1, (input.confidence ?? 0.85) - fillers * 0.03));
  const swaps = LOCAL[input.accent].flatMap(([re, to, why]) => {
    const m = input.transcript.match(re);
    return m ? [{ from: m[0], to, why }] : [];
  }).slice(0, 3);
  const natural = Math.max(0.35, Math.min(0.95, 0.6 + Math.min(words.length, 60) / 200 - swaps.length * 0.05));
  const summary = words.length < 8
    ? "Good start. Try to say a little more next time: three full sentences is the goal."
    : `Nice one: ${words.length} words at about ${Math.round(wpm)} words a minute. ${swaps.length ? "Try the swaps below to sound more local." : "Next time, try slipping in a local expression."}`;
  return { clarity, pace, natural, summary, swaps, by: "basic" };
}

export async function freeTalkFeedback(l: Learner, input: z.infer<typeof feedbackInput>): Promise<Feedback> {
  await logPractice(l.user.id, { skill: "speaking", accent: input.accent, seconds: input.seconds, correct: input.transcript ? 1 : 0, total: 1, ref: "free-talk" });
  if (!input.transcript || !aiReady() || (await capReached())) return basic(input);
  const lib = await contentBundle();
  const local = lib.phrases.filter((p) => p.accent === input.accent).slice(0, 12).map((p) => `${p.text} (${p.meaning})`).join("; ");
  try {
    const out = await ask({
      job: "speaking-feedback", tier: "haiku", userId: l.user.id, maxOutputTokens: 700, schema: result,
      system: [
        `You coach an English learner who wants to sound natural in ${ACCENTS[input.accent].long}. Their level: "${l.learner.level}".`,
        "You get a speech-recognition transcript of them answering a speaking prompt, so ignore missing punctuation and odd capitals.",
        `Score clarity, pace and how natural it sounds (0–1). They spoke for ${Math.round(input.seconds)} seconds.`,
        `Suggest up to three swaps from what they actually said to how a local would say it. Useful local expressions: ${local}.`,
        "Be warm, short and specific. Never invent words they didn't say in 'from'.",
      ].join("\n"),
      messages: [{ role: "user", content: `Prompt: ${input.prompt}\nTranscript: ${input.transcript}` }],
    });
    return { ...out, by: "ai" };
  } catch {
    return basic(input);
  }
}
