/**
 * Example data for the public pages only (landing page widgets that show what the app looks
 * like). Always shown with an "Example data" tag. Nothing in the signed-in app uses this.
 */
import type { AccentId } from "@/design/accents";
import { BADGE_DEFS, type Badge } from "./badges";

export const DEMO = {
  streak: 23,
  aura: 12480,
  /** Minutes practised, Monday to Sunday. "Today" is Thursday. */
  week: [14, 11, 18, 6, 0, 0, 0],
  today: 3,
};

export const DEMO_LEAGUE = [
  { name: "Aarav", aura: 1860, accent: "us" as AccentId, color: "#2D4EF5" },
  { name: "Zoya", aura: 1715, accent: "uk" as AccentId, color: "#DA3224" },
  { name: "Leo", aura: 1640, accent: "au" as AccentId, color: "#FFBE0B" },
  { name: "Maya", aura: 1385, accent: "uk" as AccentId, color: "#7C5CFF", you: true },
  { name: "Ishaan", aura: 1290, accent: "au" as AccentId, color: "#1E8466" },
];

const got: Record<string, string> = { "first-words": "Mar 4", "streak-7": "Mar 11", "tri-accent": "Apr 2", "mic-drop": "Oct 30" };
const progress: Record<string, [number, number]> = { "streak-30": [23, 30], chatterbox: [17, 25], "word-500": [486, 500] };

export const DEMO_BADGES: Badge[] = BADGE_DEFS.map(({ goal: _goal, ...b }) => ({ ...b, got: got[b.id], progress: progress[b.id] }));
