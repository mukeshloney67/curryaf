"use client";

/** The admin panel's saved state. Stands in for the database until there is one. */
import {
  BANK_TOTAL, DEFAULT_AI, IMPORT_CARDS, IMPORT_FILE, QUEUE, QUEUE_TOTAL, SEED_QUESTIONS, UNREAD,
  type AdminQuestion, type AISettings, type ImportCard, type LogEntry, type QueueItem, type QueueKind,
} from "@/data/admin";
import { useStored } from "./store";

export type Decision = "ok" | "no";
export type Upload = { id: number; name: string; kind: string; exam: string; year: string; key: string };

/** An id one higher than any in the list, e.g. "2403". */
export const nextId = (list: AdminQuestion[]) => String(Math.max(0, ...list.map((q) => Number(q.id) || 0)) + 1).padStart(4, "0");

/** Adds a question, or replaces the one with the same id or the same origin. */
export function upsert(list: AdminQuestion[], q: Omit<AdminQuestion, "id"> & { id?: string }): AdminQuestion[] {
  const at = list.findIndex((x) => (q.id ? x.id === q.id : !!q.origin && x.origin === q.origin));
  if (at < 0) return [{ ...q, id: q.id ?? nextId(list) }, ...list];
  return list.map((x, i) => (i === at ? { ...x, ...q, id: x.id } : x));
}

/** A question's wording with case and punctuation ignored, for spotting duplicates. */
export const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9& ]+/g, " ").replace(/\s+/g, " ").trim();

export const importOrigin = (n: number) => `import:${n}`;

const fromCard = (c: ImportCard): Omit<AdminQuestion, "id"> => {
  const opts = c.opts.filter((o) => o !== UNREAD);
  return {
    q: c.q, opts, correct: c.correct, why: "", subject: c.subject, topic: c.topic, difficulty: "medium",
    source: "pdf", exam: IMPORT_FILE.exam, year: IMPORT_FILE.year, aiSource: true, status: "live", used: 0, right: null,
    origin: importOrigin(c.n),
  };
};

/** Puts an approved card in the bank, unless another question there already asks the same thing. */
function addCard(list: AdminQuestion[], card: ImportCard) {
  const origin = importOrigin(card.n);
  const already = list.some((q) => q.origin !== origin && plain(q.q) === plain(card.q));
  return already ? list : upsert(list, fromCard(card));
}

export function useAdmin() {
  const [questions, setQuestions] = useStored<AdminQuestion[]>("admin:questions", SEED_QUESTIONS);
  const [verdicts, setVerdicts] = useStored<Record<string, boolean>>("admin:queue", {});
  const [imported, setImported] = useStored<Record<string, Decision>>("admin:import", {});
  const [bulk, setBulk] = useStored("admin:import-bulk", false);
  const [uploads, setUploads] = useStored<Upload[]>("admin:uploads", []);
  const [log, setLog] = useStored<LogEntry[]>("admin:log", []);
  const [ai, setAI] = useStored<AISettings>("admin:ai", DEFAULT_AI);

  const addLog = (text: string, color: string) =>
    setLog((l) => [{ text, color, when: "just now", at: Date.now() }, ...l].slice(0, 6));

  /* Review queue. A report also closes if its question is deleted from the bank. */
  const isOpen = (item: QueueItem) => !verdicts[item.id] && (!item.bankId || questions.some((q) => q.id === item.bankId));
  const closeItem = (id: string) => setVerdicts((v) => ({ ...v, [id]: true }));
  const waiting = (kind: QueueKind) => QUEUE_TOTAL[kind] - QUEUE.filter((i) => i.kind === kind && !isOpen(i)).length;

  /* PDF import. */
  const decided = IMPORT_CARDS.filter((c) => imported[c.n]);
  const flaggedDecided = decided.filter((c) => c.kind !== "clean").length;
  // The bulk approval already covers every clean question, seen or not.
  const checked = bulk ? IMPORT_FILE.clean + flaggedDecided : IMPORT_FILE.checked + decided.length;
  const flaggedLeft = IMPORT_FILE.flagged - flaggedDecided;

  function decide(card: ImportCard, to: Decision | undefined) {
    setImported((d) => {
      const next = { ...d };
      if (to) next[card.n] = to;
      else delete next[card.n];
      return next;
    });
    setQuestions((list) => {
      if (to !== "ok") return list.filter((q) => q.origin !== importOrigin(card.n));
      return addCard(list, card);
    });
  }

  function approveClean() {
    const cards = IMPORT_CARDS.filter((c) => c.kind === "clean" && imported[c.n] !== "no");
    setImported((d) => ({ ...d, ...Object.fromEntries(cards.map((c) => [c.n, "ok" as const])) }));
    setQuestions((list) => cards.reduce(addCard, list));
    setBulk(true);
    addLog(`You approved the clean questions from “${IMPORT_FILE.name}”.`, "#D4FF3F");
  }

  // Clean questions approved in bulk that have no sample card here still count towards the bank.
  const unseenClean = bulk ? IMPORT_FILE.clean - IMPORT_CARDS.filter((c) => c.kind === "clean").length : 0;
  const bankTotal = BANK_TOTAL + (questions.length - SEED_QUESTIONS.length) + unseenClean;

  return {
    questions, setQuestions, bankTotal,
    isOpen, closeItem, waiting,
    imported, decide, approveClean, bulk, checked, flaggedLeft,
    uploads, setUploads,
    log, addLog,
    ai, setAI,
  };
}
