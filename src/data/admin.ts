/**
 * Sample data for the admin panel, taken from the admin designs.
 * Everything here will later come from the database and the AI jobs.
 */
import { DAILY_SET } from "./bank";

export const SUBJECT_NAMES = ["J&K GK", "Current affairs", "History", "Geography", "Polity", "Science", "Ladakh GK"] as const;
export type SubjectName = (typeof SUBJECT_NAMES)[number];

export type Difficulty = "easy" | "medium" | "hard";
export type Source = "pyq" | "pdf" | "typed" | "ai";
export type Status = "live" | "draft" | "review" | "held";

export type AdminQuestion = {
  id: string;
  q: string;
  /** Four options. An imported question can arrive with three. */
  opts: string[];
  correct: number;
  why: string;
  subject: SubjectName;
  topic: string;
  difficulty: Difficulty;
  source: Source;
  exam?: string;
  year?: string;
  /** Taken from someone else's mock or book: source material only. */
  copied?: boolean;
  aiSource: boolean;
  status: Status;
  used: number;
  /** Percent of students who got it right, or null before anyone has answered. */
  right: number | null;
  /** Which import card or held AI question this came from. */
  origin?: string;
};

export const answerText = (q: Pick<AdminQuestion, "opts" | "correct">) => q.opts[q.correct] ?? "";
export const topicPath = (q: Pick<AdminQuestion, "subject" | "topic">) => `${q.subject} › ${q.topic}`;

type Seed = [
  id: string, q: string, opts: string[], correct: number, subject: SubjectName, topic: string,
  source: Source, status: Status, used: number, right: number | null, why: string, year?: string,
];

const SEEDS: Seed[] = [
  ["0412", "Which treaty of 1846 transferred Kashmir to Gulab Singh?", ["Treaty of Lahore", "Treaty of Amritsar", "Treaty of Bhyrowal", "Treaty of Salbai"], 1, "J&K GK", "Dogra rule", "pyq", "live", 412, 81, "The Treaty of Amritsar, signed on 16 March 1846, transferred Kashmir to Gulab Singh.", "2019"],
  ["1187", "The Banihal–Qazigund road tunnel is about how long?", ["8.45 km", "8.5 km", "11 km", "2.85 km"], 0, "J&K GK", "Tunnels", "pdf", "review", 96, 44, "The twin-tube road tunnel between Banihal and Qazigund is about 8.45 km long."],
  ["0233", "Who wrote the Rajatarangini?", ["Bilhana", "Kalhana", "Jonaraja", "Kshemendra"], 1, "History", "Kashmir", "typed", "live", 230, 88, "Kalhana wrote the Rajatarangini, a chronicle of the kings of Kashmir, in the 12th century."],
  ["2290", "Zoji La connects the Kashmir valley with which region?", ["Ladakh", "Jammu", "Chamba", "Kishtwar"], 0, "Geography", "Passes", "ai", "live", 54, 63, "Zoji La, on the Srinagar–Leh road, links the Kashmir valley with Ladakh."],
  ["0871", "Which Article lets the President proclaim a national emergency?", ["Article 352", "Article 356", "Article 360", "Article 368"], 0, "Polity", "Emergency", "pyq", "live", 188, 57, "Article 352 covers national emergency. 356 is President's rule and 360 is financial emergency.", "2021"],
  ["2391", "Wular Lake is fed mainly by which river?", ["Jhelum", "Chenab", "Indus", "Tawi"], 0, "Geography", "Lakes", "ai", "held", 0, null, ""],
  ["2402", "The Hemis festival is held in which region?", ["Kashmir valley", "Jammu", "Ladakh", "Kishtwar"], 2, "Ladakh GK", "Festivals", "pdf", "draft", 0, null, "The Hemis festival is held at Hemis Monastery in Ladakh."],
  ["1960", "The Chenab rail bridge stands in which district?", ["Ramban", "Reasi", "Udhampur", "Doda"], 1, "Current affairs", "Rail", "typed", "live", 301, 72, "The Chenab rail bridge is in Reasi district, on the Udhampur–Srinagar–Baramulla rail link."],
  ["0388", "On which date did Maharaja Hari Singh sign the Instrument of Accession?", ["26 October 1947", "27 October 1947", "15 August 1947", "5 August 1947"], 0, "J&K GK", "Accession", "typed", "review", 210, 51, "Maharaja Hari Singh signed on 26 October 1947. Lord Mountbatten accepted it on 27 October 1947."],
  ["0733", "The Mughal Road crosses the Pir Panjal range at which pass?", ["Banihal Pass", "Pir Ki Gali", "Zoji La", "Sinthan Top"], 1, "Geography", "Passes", "typed", "live", 142, 66, "The Mughal Road crosses the Pir Panjal at Pir Ki Gali."],
];

const fromSeed = ([id, q, opts, correct, subject, topic, source, status, used, right, why, year]: Seed): AdminQuestion => ({
  id, q, opts, correct, subject, topic, source, status, used, right, why, year,
  exam: source === "pyq" ? "JKSSB past paper" : undefined,
  difficulty: right === null ? "medium" : right >= 75 ? "easy" : right >= 55 ? "medium" : "hard",
  aiSource: source !== "ai",
});

const LETTERS = ["a", "b", "c", "d"];
const title = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** A few more from the site's own quiz bank, so search and paging have something to chew on. */
const MORE: AdminQuestion[] = DAILY_SET.filter((q) => !SEEDS.some((s) => s[1] === q.text)).map((q, i) => ({
  id: String(500 + i).padStart(4, "0"),
  q: q.text,
  opts: [...q.opts],
  correct: LETTERS.indexOf(q.correct),
  why: q.why,
  subject: q.tag.startsWith("J&K") ? "J&K GK" : q.tag.includes("POLITY") ? "Polity" : "History",
  topic: title(q.tag.split(" · ").pop()!),
  difficulty: "medium",
  source: "typed",
  aiSource: true,
  status: "live",
  used: 0,
  right: null,
}));

export const SEED_QUESTIONS: AdminQuestion[] = [...SEEDS.map(fromSeed), ...MORE];

/** Size of the whole bank in the design. The preview only carries the sample rows above. */
export const BANK_TOTAL = 2418;

/* ── Review queue ─────────────────────────────────────────────────── */

export type QueueKind = "reports" | "held";

export type QueueItem = {
  id: string;
  kind: QueueKind;
  /** The bank question this is about, if it's already in the bank. */
  bankId?: string;
  topic: string;
  origin: string;
  flag: string;
  flagBg: string;
  q: string;
  opts: string[];
  /** Short label on an option, by option number. */
  marks: Record<number, string>;
  problemKicker: string;
  problem: string;
  problemMeta: string;
  helpKicker: string;
  help: string;
  /** What a held question becomes once approved. */
  draft?: Pick<AdminQuestion, "subject" | "topic" | "correct">;
};

/** How many are waiting in the design. Two sample cards of each are carried here. */
export const QUEUE_TOTAL: Record<QueueKind, number> = { reports: 9, held: 5 };

export const QUEUE: QueueItem[] = [
  {
    id: "1187", kind: "reports", bankId: "1187", topic: "J&K GK › Tunnels", origin: "from “JKSSB Junior Assistant 2022.pdf”, page 7",
    flag: "TWO OPTIONS LOOK RIGHT", flagBg: "#FF6A2B",
    q: "The Banihal–Qazigund road tunnel is about how long?",
    opts: ["8.45 km", "8.5 km", "11 km", "2.85 km"], marks: { 0: "MARKED RIGHT", 1: "STUDENTS PICKED" },
    problemKicker: "3 STUDENT REPORTS", problem: "“8.45 and 8.5 are basically the same answer.”", problemMeta: "Answered 96 times · only 44% got it right · bank average is 68%",
    helpKicker: "AI SECOND OPINION", help: "The marked answer matches your source. Swap option B for a clearly different length, like 4.5 km, so only one option fits.",
  },
  {
    id: "0388", kind: "reports", bankId: "0388", topic: "J&K GK › Accession", origin: "typed in by you",
    flag: "ANSWER LOOKS WRONG", flagBg: "#FF6A2B",
    q: "On which date did Maharaja Hari Singh sign the Instrument of Accession?",
    opts: ["26 October 1947", "27 October 1947", "15 August 1947", "5 August 1947"], marks: { 0: "MARKED RIGHT", 1: "STUDENTS PICKED" },
    problemKicker: "2 STUDENT REPORTS", problem: "“The answer should be 27 October.”", problemMeta: "Answered 210 times · 51% got it right",
    helpKicker: "AI SECOND OPINION", help: "The marked answer is right. 27 October 1947 is when Lord Mountbatten accepted it. Adding that to the explanation should stop the confusion.",
  },
  {
    id: "AI-5521", kind: "held", topic: "Geography › Passes", origin: "AI-made for a Mughal Road weak-spot mock",
    flag: "DISAGREES WITH YOUR SOURCE", flagBg: "#FF6A2B",
    q: "The Mughal Road crosses the Pir Panjal range at which pass?",
    opts: ["Banihal Pass", "Pir Ki Gali", "Zoji La", "Sinthan Top"], marks: { 0: "AI ANSWER", 1: "YOUR SOURCE" },
    problemKicker: "WHY IT WAS HELD", problem: "The AI picked Banihal Pass. Your bank question #0733 says Pir Ki Gali.", problemMeta: "No student has seen this question.",
    helpKicker: "WHAT TO DO", help: "If your source is right, edit the answer to Pir Ki Gali and approve. If the AI is right, fix #0733 too.",
    draft: { subject: "Geography", topic: "Passes", correct: 0 },
  },
  {
    id: "AI-5534", kind: "held", bankId: "2391", topic: "Geography › Lakes", origin: "AI-made for a Kashmir lakes weak-spot mock",
    flag: "NO SOURCE FOUND", flagBg: "#E4E4E7",
    q: "Wular Lake is fed mainly by which river?",
    opts: ["Jhelum", "Chenab", "Indus", "Tawi"], marks: { 0: "AI ANSWER" },
    problemKicker: "WHY IT WAS HELD", problem: "Your bank has only 4 questions on lakes, and none of them mention what feeds Wular.", problemMeta: "No student has seen this question.",
    helpKicker: "WHAT TO DO", help: "Check it against a book you trust. If it holds, approve it: next time the AI will have a source for this fact.",
    draft: { subject: "Geography", topic: "Lakes", correct: 0 },
  },
];

/* ── PDF import under review ──────────────────────────────────────── */

export const IMPORT_FILE = { name: "JKSSB Naib Tehsildar 2023.pdf", exam: "Naib Tehsildar", year: "2023", pages: 24, page: 7, found: 100, clean: 94, flagged: 6, checked: 52 };

export type ImportKind = "nokey" | "dup" | "cut" | "clean";

export type ImportCard = {
  n: number;
  kind: ImportKind;
  subject: SubjectName;
  topic: string;
  q: string;
  opts: string[];
  correct: number;
  /** The answer is only the AI's suggestion. */
  suggested?: boolean;
  note?: string;
};

export const IMPORT_FLAGS: Record<ImportKind, [label: string, bg: string]> = {
  nokey: ["NO ANSWER IN KEY", "#FF6A2B"],
  dup: ["ALREADY IN BANK", "#FFB443"],
  cut: ["SCAN PROBLEM", "#FF6A2B"],
  clean: ["CLEAN", "#D4FF3F"],
};

/** Stands in for an option the scan couldn't read. */
export const UNREAD = "[could not read]";

export const IMPORT_CARDS: ImportCard[] = [
  { n: 31, kind: "nokey", subject: "History", topic: "Mughals", q: "Which Mughal emperor laid out the Shalimar Bagh in Srinagar?", opts: ["Akbar", "Jahangir", "Shah Jahan", "Aurangzeb"], correct: 1, suggested: true, note: "The answer key skips Q31. The AI suggests B · Jahangir (he built it in 1619 for Nur Jahan). Confirm before approving." },
  { n: 32, kind: "dup", subject: "Polity", topic: "Emergency", q: "Which Article lets the President proclaim a national emergency?", opts: ["Article 352", "Article 356", "Article 360", "Article 368"], correct: 0, note: "Same question as #0871 in your bank (PYQ 2021). Rejecting keeps the bank clean; approving just adds this paper as a second source." },
  { n: 33, kind: "cut", subject: "Geography", topic: "Ranges", q: "The Pir Panjal range separates the Kashmir valley from which region?", opts: ["Jammu region", "Ladakh", "Gilgit", UNREAD], correct: 0, note: "Option D is smudged in the scan. Type it in with Edit, or approve with three options." },
  { n: 34, kind: "clean", subject: "J&K GK", topic: "Dogra rule", q: "Who was the first Dogra ruler of Jammu & Kashmir?", opts: ["Ranbir Singh", "Gulab Singh", "Pratap Singh", "Hari Singh"], correct: 1 },
  { n: 35, kind: "clean", subject: "Geography", topic: "Lakes", q: "Dal Lake is in which city?", opts: ["Jammu", "Anantnag", "Srinagar", "Baramulla"], correct: 2 },
];

/* ── Overview ─────────────────────────────────────────────────────── */

export const COVERAGE: [SubjectName, number][] = [
  ["J&K GK", 820], ["Current affairs", 410], ["History", 380], ["Geography", 290], ["Polity", 260], ["Science", 170], ["Ladakh GK", 38],
];

/** Subjects with fewer questions than this are flagged as thin. */
export const THIN_BELOW = 100;

export type LogEntry = { text: string; when: string; color: string; at?: number };

export const SAMPLE_LOG: LogEntry[] = [
  { text: "You approved 42 questions from “JKSSB Junior Assistant 2022.pdf”.", when: "2 hours ago", color: "#D4FF3F" },
  { text: "AI wrote 120 questions on Dogra rule for 6 mocks. 118 passed the answer check.", when: "3 hours ago", color: "#B9A6FF" },
  { text: "You fixed a reported question: Banihal tunnel length.", when: "yesterday", color: "#FF8AD1" },
  { text: "Monthly AI cap raised from ₹10,000 to ₹15,000.", when: "3 days ago", color: "#FFFFFF" },
];

/* ── AI & limits ──────────────────────────────────────────────────── */

export type Model = "opus" | "sonnet" | "haiku";

export type AISettings = {
  /** Percent of a mock taken straight from the bank. */
  mix: number;
  model: Model;
  free: number;
  pro: number;
  maxQs: number;
  checker: boolean;
  hold: boolean;
  dupes: boolean;
  pauseAtCap: boolean;
};

export const DEFAULT_AI: AISettings = { mix: 50, model: "opus", free: 2, pro: 20, maxQs: 60, checker: true, hold: true, dupes: true, pauseAtCap: true };

export const SPEND = { used: 4920, cap: 15000, warnAt: 80, days: [210, 240, 180, 260, 300, 280, 320, 350, 310, 420, 560, 260, 230, 250] };
