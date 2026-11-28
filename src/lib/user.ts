"use client";

import { useStored } from "./store";
import { SAVABLE_QUESTIONS } from "@/data/bank";
import { SAVED_QUESTIONS } from "@/data/sample";

/* ── Profile ───────────────────────────────────────────────────────── */

export type Profile = { name: string; username: string; avatar: string; district: string; exam: string; goal: string };

export const DEFAULT_PROFILE: Profile = {
  name: "Zoya",
  username: "zoya.sxr",
  avatar: "#FF8AD1",
  district: "Srinagar",
  exam: "Patwari",
  goal: "serious",
};

export const useProfile = () => useStored<Profile>("profile", DEFAULT_PROFILE);

export const initialOf = (name: string) => (name.trim()[0] ?? "Z").toUpperCase();

/* ── Preferences ───────────────────────────────────────────────────── */

export type Pref = "drop" | "streak" | "league" | "calm" | "lite" | "sound";
export type Prefs = Record<Pref, boolean> & { time: string };

export const DEFAULT_PREFS: Prefs = { drop: true, streak: true, league: false, calm: false, lite: false, sound: true, time: "7:00 AM" };

export const usePrefs = () => useStored<Prefs>("prefs", DEFAULT_PREFS);

/* ── Saved questions ───────────────────────────────────────────────── */

const STARTS_SAVED = new Set(SAVED_QUESTIONS.map((q) => String(q.id)));

/** Which questions are bookmarked. The sample ones start out saved. */
export function useBookmarks() {
  const [changes, setChanges] = useStored<Record<string, boolean>>("bookmarks", {});
  const isSaved = (id: number | string) => changes[id] ?? STARTS_SAVED.has(String(id));
  const setSaved = (id: number | string, saved: boolean) => setChanges((c) => ({ ...c, [id]: saved }));
  const savedCount = SAVABLE_QUESTIONS.filter((q) => isSaved(q.id)).length;
  return { isSaved, setSaved, savedCount };
}
