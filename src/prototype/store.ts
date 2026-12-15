"use client";

/**
 * Prototype session. Phase 1 only.
 *
 * Holds the pretend learner, their choices and review toggles in localStorage under
 * "curryaf:prototype". It never touches the real sign-in (Better Auth), its cookies or the API,
 * so exploring the design can't create, read or change a real account.
 */
import { useSyncExternalStore } from "react";
import type { AccentId } from "@/design/accents";

export type Goal = "confidence" | "pronunciation" | "natives" | "abroad" | "work" | "travel" | "everyday" | "fun";
export type Level = "beginner" | "elementary" | "intermediate" | "upper" | "advanced" | "unsure";

export type ProtoState = {
  signedIn: boolean;
  /** Shows the first-time version of home (no history yet). */
  fresh: boolean;
  name: string;
  accent: AccentId;
  /** Onboarding answer "explore all three". */
  exploreAll: boolean;
  goal: Goal;
  level: Level;
  minutes: 5 | 10 | 15 | 30;
  saved: string[];
  plan: "free" | "plus";
  readNotifications: boolean;
  /** Daily challenge ids done today. Null means the persona's default. */
  daily: string[] | null;
  prefs: {
    reduceMotion: boolean;
    sounds: boolean;
    reminders: boolean;
    reminderTime: string;
    transcripts: boolean;
    speed: number;
    weeklyEmail: boolean;
    leaderboard: boolean;
  };
  /** Review toggles for supporting states. */
  sim: { offline: boolean; empty: boolean };
};

export const DEFAULT_STATE: ProtoState = {
  signedIn: false,
  fresh: false,
  name: "Maya",
  accent: "uk",
  exploreAll: false,
  goal: "confidence",
  level: "intermediate",
  minutes: 10,
  saved: ["knackered", "arvo", "rain-check", "chuffed", "servo"],
  plan: "free",
  readNotifications: false,
  daily: null,
  prefs: {
    reduceMotion: false,
    sounds: true,
    reminders: true,
    reminderTime: "19:30",
    transcripts: true,
    speed: 1,
    weeklyEmail: false,
    leaderboard: true,
  },
  sim: { offline: false, empty: false },
};

const KEY = "curryaf:prototype";
let state: ProtoState = DEFAULT_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<ProtoState>;
      state = { ...DEFAULT_STATE, ...s, prefs: { ...DEFAULT_STATE.prefs, ...s.prefs }, sim: { ...DEFAULT_STATE.sim, ...s.sim } };
    }
  } catch {
    /* Private mode or bad JSON: start fresh. */
  }
}

function emit() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    loaded = false;
    load();
    l();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = () => {
  load();
  return state;
};
const getServerSnapshot = () => DEFAULT_STATE;

export function useProto() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Whether the browser has read the saved prototype session yet. */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function setProto(patch: Partial<ProtoState> | ((s: ProtoState) => Partial<ProtoState>)) {
  load();
  const p = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...p };
  emit();
}

export function setPrefs(patch: Partial<ProtoState["prefs"]>) {
  setProto((s) => ({ prefs: { ...s.prefs, ...patch } }));
}

export function setSim(patch: Partial<ProtoState["sim"]>) {
  setProto((s) => ({ sim: { ...s.sim, ...patch } }));
}

export function toggleSaved(id: string) {
  setProto((s) => ({ saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [id, ...s.saved] }));
}

/** Pretend sign-in as the demo learner. `fresh` starts with no history (first-time experience). */
export function signInDemo(opts: { fresh?: boolean; name?: string } = {}) {
  setProto({ signedIn: true, fresh: !!opts.fresh, daily: null, saved: opts.fresh ? [] : DEFAULT_STATE.saved, name: opts.name?.trim() || DEFAULT_STATE.name });
}

export function signOutDemo() {
  setProto({ signedIn: false });
}

export function resetProto() {
  state = DEFAULT_STATE;
  emit();
}
