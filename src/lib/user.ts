"use client";

import { useStored } from "./store";
import { SAVABLE_QUESTIONS } from "@/data/bank";
import { SAVED_QUESTIONS } from "@/data/sample";

/* ── Profile ───────────────────────────────────────────────────────── */

export type Profile = {
  name: string; username: string; avatar: string; district: string; exam: string; goal: string;
  /** Ten digits. Sign-up and the account settings change it. */
  phone: string;
  google: boolean;
};

export const DEFAULT_PROFILE: Profile = {
  name: "Zoya",
  username: "zoya.sxr",
  avatar: "#FF8AD1",
  district: "Srinagar",
  exam: "Patwari",
  goal: "serious",
  phone: "9876543210",
  google: true,
};

/** Saved before the phone and Google fields existed? Fill them in from the defaults. */
export function useProfile() {
  const [saved, set] = useStored<Profile>("profile", DEFAULT_PROFILE);
  return [{ ...DEFAULT_PROFILE, ...saved }, set] as const;
}

export const maskPhone = (digits: string) => `+91 ••••• •${digits.slice(-4)}`;

export const initialOf = (name: string) => (name.trim()[0] ?? "Z").toUpperCase();

/* ── Preferences ───────────────────────────────────────────────────── */

export type Pref = "drop" | "streak" | "league" | "calm" | "lite" | "sound";
export type Prefs = Record<Pref, boolean> & { time: string };

export const DEFAULT_PREFS: Prefs = { drop: true, streak: true, league: false, calm: false, lite: false, sound: true, time: "7:00 AM" };

export const usePrefs = () => useStored<Prefs>("prefs", DEFAULT_PREFS);

/* ── Plan ──────────────────────────────────────────────────────────── */

export type Plan = { tier: "free" | "pro" | "pack"; billing?: "month" | "year"; exam?: string; since?: string };

export const FREE_PLAN: Plan = { tier: "free" };

/** The plan in this browser. Payments aren't connected yet, so checkout sets this directly. */
export const usePlan = () => useStored<Plan>("plan", FREE_PLAN);

export const planName = (p: Plan) => (p.tier === "pro" ? "Pro" : p.tier === "pack" ? `${p.exam} pack` : "Free");

/** Whether a Pro-only mock is open to this plan. `exam` is the mock's exam, or "Any". */
export const unlocks = (p: Plan, exam: string) => p.tier === "pro" || (p.tier === "pack" && p.exam === exam);

/* ── Notes marked as learned ───────────────────────────────────────── */

/** Which topic notes the student has marked as learned, by page address. */
export function useLearned() {
  const [learned, setMap] = useStored<Record<string, boolean>>("notes-learned", {});
  const isLearned = (href: string) => !!learned[href];
  const setLearned = (href: string, on: boolean) =>
    setMap((m) => {
      const next = { ...m };
      if (on) next[href] = true;
      else delete next[href];
      return next;
    });
  return { isLearned, setLearned };
}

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
