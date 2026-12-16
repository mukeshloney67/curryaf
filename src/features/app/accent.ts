"use client";

import { usePathname } from "next/navigation";
import type { AccentId } from "@/design/accents";
import { useMe } from "@/lib/session";

const BY_PATH: Record<string, AccentId> = { australian: "au", british: "uk", american: "us" };

/** The accent the learner is in right now: the accent page they're on, otherwise their last choice. */
export function useAppAccent(): AccentId {
  const path = usePathname();
  const { learner } = useMe();
  const seg = path.split("/")[1] ?? "";
  return BY_PATH[seg] ?? learner?.accent ?? "uk";
}

export const GREETINGS: Record<AccentId, (name: string) => { hi: string; nudge: string }> = {
  uk: (n) => ({ hi: `Alright, ${n}?`, nudge: "Ready to sound a little more British today?" }),
  us: (n) => ({ hi: `Hey ${n}, what's up?`, nudge: "Let's get you sounding a little more American today." }),
  au: (n) => ({ hi: `G'day, ${n}!`, nudge: "Keen for a bit of Aussie English this arvo?" }),
};
