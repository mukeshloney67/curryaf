"use client";

/** Small helpers shared by the admin screens. All data comes from /api/admin. */
import { SUBJECTS, type Subject } from "@/server/content/classify";
import type { AdminQuestion } from "./types";

export { SUBJECTS };
export { useDebounced } from "./api";
export type SubjectName = Subject;
export type Source = AdminQuestion["source"];
export type Status = AdminQuestion["status"];
export type Difficulty = AdminQuestion["difficulty"];

export const answerText = (q: { opts: string[]; correct: number }) => q.opts[q.correct] ?? "";
export const topicPath = (q: { subject: string; topic: string }) => `${q.subject} › ${q.topic}`;

/** Stands in for an option the scan couldn't read. */
export const UNREAD = "[could not read]";

/** The value, once it has stopped changing for a moment. For search boxes. */
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** "just now", "5 min ago", "3 hours ago", "2 days ago". */
export function ago(at: string, now = Date.now()) {
  const mins = Math.floor((now - Date.parse(at)) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  return hours < 24 ? `${plural(hours, "hour")} ago` : `${plural(Math.floor(hours / 24), "day")} ago`;
}
