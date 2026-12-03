/**
 * Weak spot mock settings shared by the builder and the play screen: the options, their labels,
 * the clock rule and the links. The questions themselves come from the server.
 */

export type Subject = "jk" | "static" | "ca" | "auto";
export type Heat = "warm" | "exam" | "brutal";
export type Reveal = "end" | "each";
export type Key = "a" | "b" | "c" | "d";

export type MockConfig = { topic: string; subject: Subject; n: number; heat: Heat; neg: boolean; reveal: Reveal };

export const MIN_QS = 5;
export const MAX_QS = 60;
export const NEGATIVE = 0.25;

/** Under 10 questions: 5 minutes. Every 10 more adds 5 minutes, up to 30 minutes for 50 to 60. */
export function minutesFor(n: number) {
  return n >= 50 ? 30 : (Math.floor(n / 10) + 1) * 5;
}

export const TIME_TIERS: { mins: number; range: string }[] = [
  { mins: 5, range: "5–9" },
  { mins: 10, range: "10–19" },
  { mins: 15, range: "20–29" },
  { mins: 20, range: "30–39" },
  { mins: 25, range: "40–49" },
  { mins: 30, range: "50–60" },
];

export const QUICK_PICKS = [5, 10, 15, 20, 30, 40, 50, 60];

export const SUBJECTS: [Subject, string][] = [
  ["jk", "J&K GK"],
  ["static", "Static GK"],
  ["ca", "Current Affairs"],
  ["auto", "not sure, you guess"],
];

export const HEATS: { id: Heat; label: string; text: string; bg: string }[] = [
  { id: "warm", label: "warm-up", text: "Straight facts. Build the base before you speed up.", bg: "#B9A6FF" },
  { id: "exam", label: "exam-level", text: "Pitched like recent JKSSB papers. Some traps.", bg: "#D4FF3F" },
  { id: "brutal", label: "brutal", text: "Close options, tricky dates, statement pairs. No mercy.", bg: "#FF6A2B" },
];

export const heatLabel = (h: Heat) => HEATS.find((x) => x.id === h)!.label;
export const subjectLabel = (s: Subject) => (s === "auto" ? "we'll figure it out" : SUBJECTS.find((x) => x[0] === s)![1]);

export const TOPIC_IDEAS: { label: string; subject: Subject }[] = [
  { label: "Mughal gardens of Kashmir", subject: "jk" },
  { label: "Shrines & saints of J&K", subject: "jk" },
  { label: "Fundamental Rights & Duties", subject: "static" },
  { label: "Indian rivers & dams", subject: "static" },
  { label: "Government schemes 2026", subject: "ca" },
  { label: "Awards & honours 2026", subject: "ca" },
];

/* ── Links ────────────────────────────────────────────────────────── */

export const DEFAULT_CONFIG: MockConfig = { topic: "", subject: "auto", n: 20, heat: "exam", neg: true, reveal: "end" };

const clampN = (n: number) => Math.min(MAX_QS, Math.max(MIN_QS, Math.round(n)));
const pick = <T extends string>(v: string | null, ok: readonly T[], fallback: T) => (v && (ok as readonly string[]).includes(v) ? (v as T) : fallback);

/** Reads a config from ?topic=…&n=… so builder links (run it back, turn up the heat) can prefill it. */
export function configFromQuery(q: { get(name: string): string | null }): MockConfig {
  const n = Number(q.get("n"));
  return {
    topic: (q.get("topic") ?? "").slice(0, 120),
    subject: pick(q.get("subject"), ["jk", "static", "ca", "auto"] as const, DEFAULT_CONFIG.subject),
    n: Number.isFinite(n) && n > 0 ? clampN(n) : DEFAULT_CONFIG.n,
    heat: pick(q.get("heat"), ["warm", "exam", "brutal"] as const, DEFAULT_CONFIG.heat),
    neg: q.get("neg") !== "0",
    reveal: pick(q.get("reveal"), ["end", "each"] as const, DEFAULT_CONFIG.reveal),
  };
}

function toQuery(cfg: Partial<MockConfig>) {
  const p = new URLSearchParams();
  if (cfg.topic) p.set("topic", cfg.topic);
  if (cfg.subject) p.set("subject", cfg.subject);
  if (cfg.n) p.set("n", String(cfg.n));
  if (cfg.heat) p.set("heat", cfg.heat);
  if (cfg.neg === false) p.set("neg", "0");
  if (cfg.reveal) p.set("reveal", cfg.reveal);
  return p.toString();
}

export const builderHref = (cfg: Partial<MockConfig> = {}) => `/weak-spot${Object.keys(cfg).length ? `?${toQuery(cfg)}` : ""}`;
export const playHref = (cfg: MockConfig) => `/weak-spot/play?${toQuery(cfg)}`;
