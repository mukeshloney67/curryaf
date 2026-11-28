"use client";

/** What the student has actually done in this browser: quiz attempts, mocks and mistakes. */
import type { Key } from "@/data/weakspot";
import { useStored } from "./store";

export type Pick = Key | "skip";

/** The latest daily drop, one pick per question in order. */
export type DailyAttempt = { picks: Pick[]; seconds: number; aura: number };

export const useDailyAttempt = () => useStored<DailyAttempt | null>("daily-attempt", null);

export type MockResult = {
  right: number;
  wrong: number;
  skipped: number;
  score: number;
  seconds: number;
  sections: { label: string; right: number; of: number }[];
};

/** Latest result of each mock, by title. */
export const useMockResults = () => useStored<Record<string, MockResult>>("mock-results", {});

export const MISTAKES_KEY = "mistakes";

/** Questions got wrong and not yet put right, newest last. */
export function useMistakes() {
  const [ids, setIds] = useStored<string[]>(MISTAKES_KEY, []);
  /** Pass [id, true] for a wrong answer and [id, false] for a right one. */
  const record = (answers: [id: string | number, wrong: boolean][]) =>
    setIds((prev) => {
      let next = prev;
      for (const [id, wrong] of answers) {
        next = next.filter((x) => x !== String(id));
        if (wrong) next = [...next, String(id)];
      }
      return next;
    });
  return { ids, record };
}
