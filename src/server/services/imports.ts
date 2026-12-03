/**
 * PDF imports: the admin uploads a past paper (and its answer key, if separate), the AI reads
 * every question out of it, and each one becomes a card to approve or reject. Clean cards can
 * be approved together; anything odd (no answer in the key, an unreadable option, already in the
 * bank) waits for a person.
 */
import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { importCards, imports, mocks, questions } from "../db/schema";
import { ask } from "../ai";
import { fail, type Viewer } from "../http";
import { readLink, readStored, removeStored, uploadTarget } from "../storage";
import { areaFor, overlap, SUBJECTS, tagFor, topicKeyFor, type Subject } from "../content/classify";
import { LOG_COLORS, logAdmin, removeQuestions, similar } from "./admin";
import { newQuestionId } from "./writer";

export const UNREAD = "[could not read]";

export const newImportInput = z.object({
  name: z.string().trim().min(1).max(160).regex(/\.pdf$/i, "Only PDF files."),
  kind: z.enum(["Past paper", "Practice set", "Book chapter"]).default("Past paper"),
  exam: z.string().trim().min(1).max(60),
  year: z.string().regex(/^(19|20)\d{2}$/, "Year looks wrong."),
  key: z.enum(["inside", "separate", "none"]).default("inside"),
});

/** Step 1: an import row and where the browser should upload the files. */
export async function createImport(v: Viewer, input: z.infer<typeof newImportInput>) {
  const id = randomUUID();
  const base = `${new Date().getFullYear()}/${id}`;
  const path = `${base}/paper.pdf`;
  const keyPath = input.key === "separate" ? `${base}/key.pdf` : null;
  await db.insert(imports).values({ id, name: input.name, kind: input.kind, exam: input.exam, year: input.year, path, keyPath, createdBy: v.user.id });
  return { id, upload: { paper: await uploadTarget(path), key: keyPath ? await uploadTarget(keyPath) : null } };
}

/* ── Reading ──────────────────────────────────────────────────────── */

const readSchema = z.object({
  pages: z.number().int().describe("Number of pages in the paper."),
  questions: z.array(z.object({
    n: z.number().int().describe("Question number as printed."),
    page: z.number().int().describe("Page it is printed on."),
    text: z.string().describe("The question exactly as printed, fixing only obvious OCR spacing."),
    options: z.array(z.string()).min(2).max(4).describe(`The options as printed, in order. Write "${UNREAD}" for an option you cannot read.`),
    keyAnswer: z.number().int().min(-1).max(3).describe("Index of the answer given in the answer key, or -1 if the key doesn't cover this question."),
    suggested: z.number().int().min(-1).max(3).describe("Your own answer, from knowledge. -1 if unsure."),
    reason: z.string().describe("One sentence: the fact behind the right answer."),
    subject: z.enum(SUBJECTS).describe("Best fit subject."),
    topic: z.string().describe("A 1-3 word topic, e.g. 'Dogra rule', 'Passes', 'Emergency'."),
  })),
});

/** Step 2: the AI reads the paper. Runs after the response, so the admin isn't kept waiting. */
export async function readImport(id: string, userId: string | null) {
  const [imp] = await db.select().from(imports).where(eq(imports.id, id));
  if (!imp) return;
  try {
    const paper = await readStored(imp.path);
    const key = imp.keyPath ? await readStored(imp.keyPath) : null;
    const out = await ask({
      job: "import", tier: "sonnet", userId, schema: readSchema, ignoreCap: true, maxOutputTokens: 64_000,
      system: "You read scanned and digital JKSSB exam papers and pull out every multiple-choice question exactly as printed. Never skip a question, never merge two, never rewrite wording. If the answer key is a separate document, match it by question number.",
      messages: [{
        role: "user",
        content: [
          { type: "text", text: `Read every question in this ${imp.kind.toLowerCase()} (${imp.exam}, ${imp.year}).${key ? " The second file is its answer key." : " The answer key, if any, is inside the paper (often on the last pages)."}` },
          { type: "file", mediaType: "application/pdf", data: paper, filename: "paper.pdf" },
          ...(key ? [{ type: "file" as const, mediaType: "application/pdf", data: key, filename: "key.pdf" }] : []),
        ],
      }],
    });

    const cards: (typeof importCards.$inferInsert)[] = [];
    const seen = new Set<number>();
    for (const q of out.questions) {
      if (seen.has(q.n)) continue;
      seen.add(q.n);
      const options = q.options.map((o) => o.trim()).filter(Boolean);
      const unreadable = options.some((o) => o === UNREAD) || options.length < 4;
      const twin = await similar(q.text);
      const noKey = q.keyAnswer < 0;
      const correct = noKey ? Math.max(0, q.suggested) : q.keyAnswer;
      let kind: "nokey" | "dup" | "cut" | "clean" = "clean";
      let note: string | null = null;
      if (twin && (twin.exact || overlap(twin.q, q.text) >= 0.85)) {
        kind = "dup";
        note = `Same question as #${twin.id} in your bank. Rejecting keeps the bank clean; approving keeps both.`;
      } else if (noKey) {
        kind = "nokey";
        note = q.suggested >= 0
          ? `The answer key skips Q${q.n}. The AI suggests ${"ABCD"[q.suggested]} · ${options[q.suggested] ?? "?"} (${q.reason}). Confirm before approving.`
          : `The answer key skips Q${q.n} and the AI isn't sure either. Set the answer with Edit.`;
      } else if (unreadable) {
        kind = "cut";
        note = options.length < 4 && !options.includes(UNREAD)
          ? `Only ${options.length} options were printed or readable. Type the missing one in with Edit, or approve as is.`
          : "An option is smudged in the scan. Type it in with Edit, or approve without it.";
      }
      cards.push({
        importId: id, n: q.n, kind, subject: q.subject, topic: q.topic.slice(0, 60), text: q.text, options, correct,
        why: q.reason, suggested: noKey, note, page: q.page,
      });
    }
    await db.transaction(async (tx) => {
      await tx.delete(importCards).where(eq(importCards.importId, id));
      if (cards.length) await tx.insert(importCards).values(cards);
      await tx.update(imports).set({ status: "ready", pages: out.pages, error: null }).where(eq(imports.id, id));
      await logAdmin(null, `AI read “${imp.name}”: ${cards.length} questions, ${cards.filter((c) => c.kind === "clean").length} clean.`, LOG_COLORS.ai, tx);
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    await db.update(imports).set({ status: "failed", error: message.slice(0, 300) }).where(eq(imports.id, id));
  }
}

/** Marks an uploaded import as being read. The caller schedules readImport after the response. */
export async function startReading(id: string) {
  const imp = await importOf(id);
  // A read that hasn't finished in 15 minutes has died (functions stop long before that).
  const stale = !imp.readStartedAt || Date.now() - imp.readStartedAt.getTime() > 15 * 60_000;
  if (imp.status === "reading" && !stale) fail(409, "Already reading it.");
  await db.update(imports).set({ status: "reading", error: null, readStartedAt: new Date() }).where(eq(imports.id, id));
  return { status: "reading" as const };
}

/* ── Reviewing cards ──────────────────────────────────────────────── */

export async function listImports() {
  const rows = await db.execute<{ id: string; name: string; kind: string; exam: string; year: string; status: string; error: string | null; pages: number | null; created_at: string; found: number; clean: number; flagged: number; decided: number; approved: number }>(sql`
    select i.id, i.name, i.kind, i.exam, i.year, i.status, i.error, i.pages, i.created_at,
      count(c.n)::int as found,
      count(c.n) filter (where c.kind = 'clean')::int as clean,
      count(c.n) filter (where c.kind <> 'clean')::int as flagged,
      count(c.n) filter (where c.decision is not null)::int as decided,
      count(c.n) filter (where c.decision = 'ok')::int as approved
    from imports i left join import_cards c on c.import_id = i.id
    group by i.id order by i.created_at desc limit 50`);
  return rows.rows;
}

/** Where the admin's browser can read the paper (or its key) itself. */
export async function importFile(id: string, which: "paper" | "key") {
  const imp = await importOf(id);
  const p = which === "key" ? imp.keyPath : imp.path;
  if (!p) fail(404, "This import has no separate key.", "not_found");
  return { path: p!, link: await readLink(p!) };
}

export async function getImport(id: string) {
  const imp = await importOf(id);
  const cards = await db.select().from(importCards).where(eq(importCards.importId, id)).orderBy(importCards.n);
  const clean = cards.filter((c) => c.kind === "clean");
  const flagged = cards.filter((c) => c.kind !== "clean");
  return {
    id: imp.id, name: imp.name, kind: imp.kind, exam: imp.exam, year: imp.year, pages: imp.pages, status: imp.status, error: imp.error,
    bulkApproved: imp.bulkApproved,
    found: cards.length, clean: clean.length, flagged: flagged.length,
    checked: cards.filter((c) => c.decision).length,
    flaggedLeft: flagged.filter((c) => !c.decision).length,
    cards: cards.map((c) => ({
      n: c.n, kind: c.kind, subject: c.subject, topic: c.topic, q: c.text, opts: c.options, correct: c.correct, why: c.why,
      suggested: c.suggested, note: c.note, page: c.page, decision: c.decision as "ok" | "no" | null, questionId: c.questionId,
    })),
  };
}

export const cardInput = z.object({
  decision: z.enum(["ok", "no"]).nullable(),
  /** Edits made before approving. */
  q: z.string().trim().min(5).max(600).optional(),
  opts: z.array(z.string().trim().min(1).max(200)).min(3).max(4).optional(),
  correct: z.number().int().min(0).max(3).optional(),
  subject: z.enum(SUBJECTS).optional(),
  topic: z.string().trim().min(1).max(60).optional(),
  why: z.string().trim().max(1200).optional(),
});

type CardRow = typeof importCards.$inferSelect;
type ImportRow = typeof imports.$inferSelect;

/** Files an approved card in the bank, unless the bank already asks the very same thing. */
async function addCard(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], imp: ImportRow, c: CardRow, v: Viewer) {
  if (c.questionId) return c.questionId;
  const twin = await similar(c.text);
  if (twin?.exact) return twin.id;
  const options = c.options.filter((o) => o !== UNREAD);
  const subject = c.subject as Subject;
  const area = areaFor(subject, c.topic, c.text);
  const topicKey = area === "jk" || area === "static" ? topicKeyFor(area, c.topic, c.text) : null;
  const id = await newQuestionId(tx);
  await tx.insert(questions).values({
    id, text: c.text, options, correct: Math.min(c.correct, options.length - 1), why: c.why, area, subject, topic: c.topic, tag: tagFor(area, subject, c.topic), topicKey,
    // Questions copied from someone else's book stay drafts: AI source material, never shown word for word.
    source: imp.kind === "Past paper" ? "pyq" : "pdf", status: imp.kind === "Book chapter" ? "draft" : "live", exam: imp.exam, year: imp.year,
    copied: imp.kind === "Book chapter", aiSource: true, origin: `import:${imp.id}:${c.n}`, createdBy: v.user.id,
  });
  return id;
}

export async function decideCard(v: Viewer, importId: string, n: number, input: z.infer<typeof cardInput>) {
  const { imp, card } = await cardOf(importId, n);
  const edits = {
    ...(input.q ? { text: input.q } : {}),
    ...(input.opts ? { options: input.opts } : {}),
    ...(input.correct !== undefined ? { correct: input.correct } : {}),
    ...(input.subject ? { subject: input.subject } : {}),
    ...(input.topic ? { topic: input.topic } : {}),
    ...(input.why !== undefined ? { why: input.why } : {}),
  };
  if (edits.options && (edits.correct ?? card.correct) >= edits.options.length) fail(400, "The right answer must be one of the options.");
  await db.transaction(async (tx) => {
    const next = { ...card, ...edits };
    if (input.decision === "ok") {
      // An edit after approval replaces the bank copy.
      if (card.questionId && Object.keys(edits).length) await removeQuestions(null, [card.questionId], tx);
      const qid = await addCard(tx, imp, { ...next, questionId: Object.keys(edits).length ? null : card.questionId }, v);
      await tx.update(importCards).set({ ...edits, decision: "ok", questionId: qid }).where(and(eq(importCards.importId, importId), eq(importCards.n, n)));
    } else {
      if (card.questionId) await removeQuestions(null, [card.questionId], tx);
      await tx.update(importCards).set({ ...edits, decision: input.decision, questionId: null }).where(and(eq(importCards.importId, importId), eq(importCards.n, n)));
    }
  });
  return getImport(importId);
}

async function importOf(importId: string) {
  if (!z.uuid().safeParse(importId).success) fail(404, "That import doesn't exist.", "not_found");
  const [imp] = await db.select().from(imports).where(eq(imports.id, importId));
  if (!imp) fail(404, "That import doesn't exist.", "not_found");
  return imp!;
}

async function cardOf(importId: string, n: number) {
  const imp = await importOf(importId);
  const [card] = await db.select().from(importCards).where(and(eq(importCards.importId, importId), eq(importCards.n, n)));
  if (!card) fail(404, "That question isn't in this import.", "not_found");
  return { imp, card: card! };
}

/** Approves every clean card nobody has rejected. */
export async function approveClean(v: Viewer, importId: string) {
  const imp = await importOf(importId);
  const cards = await db.select().from(importCards).where(and(eq(importCards.importId, importId), eq(importCards.kind, "clean"), isNull(importCards.decision)));
  await db.transaction(async (tx) => {
    for (const c of cards) {
      const qid = await addCard(tx, imp, c, v);
      await tx.update(importCards).set({ decision: "ok", questionId: qid }).where(and(eq(importCards.importId, importId), eq(importCards.n, c.n)));
    }
    await tx.update(imports).set({ bulkApproved: true }).where(eq(imports.id, importId));
    await logAdmin(v, `You approved ${cards.length} clean questions from “${imp.name}”.`, LOG_COLORS.approve, tx);
  });
  return getImport(importId);
}

/** Turns an import's approved questions into a past-paper mock, in the paper's own order. */
export async function paperFromImport(v: Viewer, importId: string, minutes: number, pro: boolean) {
  const imp = await importOf(importId);
  const ids = (await db.select({ id: importCards.questionId }).from(importCards)
    .where(and(eq(importCards.importId, importId), eq(importCards.decision, "ok"))).orderBy(importCards.n)).map((r) => r.id!).filter(Boolean);
  const live = ids.length ? (await db.select({ id: questions.id }).from(questions).where(and(inArray(questions.id, ids), eq(questions.status, "live")))).map((r) => r.id) : [];
  const ordered = ids.filter((id) => live.includes(id));
  if (ordered.length < 10) fail(409, "Approve at least 10 questions from this paper first.");
  const id = `pyq-${imp.exam.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${imp.year}-${importId.slice(0, 6)}`;
  // Titles are unique, and one year can have several papers (shifts), so later ones get a number.
  const base = `${imp.exam} ${imp.year} · past paper`;
  const taken = new Set((await db.select({ id: mocks.id, title: mocks.title }).from(mocks)
    .where(sql`${mocks.title} = ${base} or ${mocks.title} like ${`${base} (%)`}`)).filter((m) => m.id !== id).map((m) => m.title));
  let title = base;
  for (let n = 2; taken.has(title); n++) title = `${base} (${n})`;
  await db.insert(mocks).values({
    id, title, exam: imp.exam, type: "pyq", meta: `${ordered.length} Qs · ${minutes} min · as asked in ${imp.year}`, pro,
    durationSec: minutes * 60, sections: [{ label: "Paper", count: ordered.length }], questionIds: ordered,
  }).onConflictDoUpdate({ target: mocks.id, set: { questionIds: ordered, durationSec: minutes * 60, pro, meta: `${ordered.length} Qs · ${minutes} min · as asked in ${imp.year}` } });
  await logAdmin(v, `You made the past-paper mock “${title}”.`, LOG_COLORS.approve);
  return { mockId: id };
}

export async function deleteImport(v: Viewer, importId: string) {
  const imp = await importOf(importId);
  // Approved questions stay in the bank; only the files and the cards go.
  await db.delete(imports).where(eq(imports.id, importId));
  await removeStored([imp.path, ...(imp.keyPath ? [imp.keyPath] : [])]).catch(() => undefined);
  await logAdmin(v, `You deleted the import “${imp.name}”. Approved questions stay in the bank.`, LOG_COLORS.remove);
  return { deleted: true };
}

