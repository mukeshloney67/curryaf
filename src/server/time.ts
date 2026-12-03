/** Dates in India time. The daily drop, streaks and the league all turn over at midnight IST. */

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** "2026-12-03" for the IST day that `at` falls in. */
export function istDay(at: Date = new Date()) {
  return new Date(at.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** The instant an IST day starts. */
export function istDayStart(day: string) {
  return new Date(Date.parse(`${day}T00:00:00Z`) - IST_OFFSET_MS);
}

export function addDays(day: string, n: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** 0 for Monday … 6 for Sunday, in IST. */
export function istWeekday(day: string) {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
}

/** The Monday that starts the IST week containing `day`. */
export function weekStart(day: string) {
  return addDays(day, -istWeekday(day));
}

export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

/** "friday, 27 november" */
export function longDay(day: string) {
  const d = new Date(`${day}T00:00:00Z`);
  return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).toLowerCase().replace(/^(\w+) /, "$1, ");
}

/** The IST hour (0–23) of an instant. */
export function istHour(at: Date) {
  return new Date(at.getTime() + IST_OFFSET_MS).getUTCHours();
}
