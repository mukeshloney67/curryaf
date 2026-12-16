/** Achievement badges: what each one is for. The server works out who has earned which. */
import type { IconName } from "@/design/icons";

export type BadgeTone = "au" | "uk" | "us" | "aura" | "flame" | "good";

export type BadgeDef = { id: string; name: string; how: string; icon: IconName; tone: BadgeTone; goal: number };

/** A badge as a learner sees it: earned (with the date), or in progress. */
export type Badge = Omit<BadgeDef, "goal"> & { got?: string; progress?: [number, number] };

export const BADGE_DEFS: BadgeDef[] = [
  { id: "first-words", name: "First words", how: "Finish your first lesson.", icon: "sparkle", tone: "aura", goal: 1 },
  { id: "streak-7", name: "Week one", how: "Practise 7 days in a row.", icon: "flame", tone: "flame", goal: 7 },
  { id: "streak-30", name: "Habit formed", how: "Practise 30 days in a row.", icon: "flame", tone: "flame", goal: 30 },
  { id: "tri-accent", name: "Three-way talker", how: "Finish a lesson in all three accents.", icon: "globe", tone: "aura", goal: 3 },
  { id: "chuffed", name: "Well chuffed", how: "Finish every lesson in a British unit.", icon: "star", tone: "uk", goal: 1 },
  { id: "flapped-t", name: "Flapped T", how: "Score 90% or more saying something in American English.", icon: "wave", tone: "us", goal: 1 },
  { id: "arvo", name: "Arvo regular", how: "Practise Australian English on 10 afternoons.", icon: "clock", tone: "au", goal: 10 },
  { id: "chatterbox", name: "Chatterbox", how: "Finish 25 conversations.", icon: "chat", tone: "good", goal: 25 },
  { id: "mic-drop", name: "Mic drop", how: "Get a perfect speaking score.", icon: "mic", tone: "aura", goal: 1 },
  { id: "word-500", name: "Word hoard", how: "Learn 500 words and expressions.", icon: "cards", tone: "good", goal: 500 },
  { id: "night-owl", name: "Night owl", how: "Practise after 11pm on five nights.", icon: "star", tone: "us", goal: 5 },
  { id: "slang-50", name: "Slang scholar", how: "Save 50 expressions.", icon: "quote", tone: "uk", goal: 50 },
];

export const badgeDef = (id: string) => BADGE_DEFS.find((b) => b.id === id);
