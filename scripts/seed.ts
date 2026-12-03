/**
 * Loads the starting content: every question the site shipped with, the starter mocks,
 * the exam list and the default AI settings. Safe to run again: it never overwrites.
 *
 *   npm run db:seed
 *
 * Only real content is loaded. Sample statistics (student reports, scores, league
 * standings, "answered 412 times") are left out, so the real numbers start at zero.
 */
import { sql } from "drizzle-orm";
import { db, pool } from "../src/server/db";
import { exams, mocks, questions, settings } from "../src/server/db/schema";
import { DAILY_SET, EXAM_PAPER } from "../src/data/bank";
import { EXAMS, STATIC_QUIZ, type Question } from "../src/data/sample";
import { GROUPS } from "../src/data/weakspot-bank";
import { DEFAULT_AI } from "../src/data/admin";
import { buildMockPaper, MOCK_PLANS } from "../src/server/content/mocks";
import { plain, subjectFor, topicKeyFor } from "../src/server/content/classify";

type Row = typeof questions.$inferInsert;
const KEYS = ["a", "b", "c", "d"];
const title = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

function fromQuiz(q: Question): Row {
  const [head, ...rest] = q.tag.split(" · ");
  const tail = rest.join(" · ") || head;
  const area: Row["area"] = head === "REASONING" ? "reasoning" : head === "ENGLISH" ? "english" : head.startsWith("STATIC") ? "static" : head.startsWith("CURRENT") ? "ca" : "jk";
  const topicKey = topicKeyFor(area, tail, q.text);
  const hint = q.hint.startsWith("psst… it's not") ? null : q.hint;
  return {
    id: String(q.savedId), text: q.text, options: [...q.opts], correct: KEYS.indexOf(q.correct), why: q.why, hint,
    area, subject: subjectFor(area, topicKey), topic: title(tail), part: null, tag: q.tag, topicKey,
    source: "typed", status: "live",
  };
}

function allQuestions(): Row[] {
  const rows = new Map<string, Row>();
  const add = (r: Row) => {
    const key = plain(r.text);
    if (![...rows.values()].some((x) => plain(x.text) === key) && !rows.has(r.id)) rows.set(r.id, r);
  };
  // The designed wording first, so it wins over later copies of the same fact.
  for (const q of [...DAILY_SET, ...STATIC_QUIZ, ...EXAM_PAPER]) add(fromQuiz(q));
  for (const g of GROUPS) {
    g.qs.forEach((q, i) => {
      const area = g.subject === "static" ? "static" : g.subject === "ca" ? "ca" : "jk";
      const topicKey = topicKeyFor(area, `${g.label} ${q.part}`, q.text);
      add({
        id: `${g.id}-${i}`, text: q.text, options: [...q.opts], correct: KEYS.indexOf(q.correct), why: q.why, hint: null,
        area, subject: subjectFor(area, topicKey), topic: title(g.label), part: q.part,
        tag: `${g.label} · ${q.part.toUpperCase()}`, topicKey, source: "typed", status: "live",
      });
    });
  }
  return [...rows.values()];
}

/** The admin designs' own bank entries that aren't already above, with their workflow states. */
const ADMIN_EXTRA: Row[] = [
  { id: "1187", text: "The Banihal–Qazigund road tunnel is about how long?", options: ["8.45 km", "8.5 km", "11 km", "2.85 km"], correct: 0, why: "The twin-tube road tunnel between Banihal and Qazigund is about 8.45 km long.", area: "jk", subject: "J&K GK", topic: "Tunnels", tag: "J&K GK · TUNNELS", topicKey: "jk:geo", source: "pdf", status: "review" },
  { id: "0233", text: "Who wrote the Rajatarangini?", options: ["Bilhana", "Kalhana", "Jonaraja", "Kshemendra"], correct: 1, why: "Kalhana wrote the Rajatarangini, a chronicle of the kings of Kashmir, in the 12th century.", area: "jk", subject: "History", topic: "Kashmir", tag: "J&K GK · HISTORY", topicKey: "jk:anc", source: "typed", status: "live" },
  { id: "2290", text: "Zoji La connects the Kashmir valley with which region?", options: ["Ladakh", "Jammu", "Chamba", "Kishtwar"], correct: 0, why: "Zoji La, on the Srinagar–Leh road, links the Kashmir valley with Ladakh.", area: "jk", subject: "Geography", topic: "Passes", tag: "J&K GK · GEOGRAPHY", topicKey: "jk:geo", source: "ai", status: "live" },
  { id: "0871", text: "Which Article lets the President proclaim a national emergency?", options: ["Article 352", "Article 356", "Article 360", "Article 368"], correct: 0, why: "Article 352 covers national emergency. 356 is President's rule and 360 is financial emergency.", area: "static", subject: "Polity", topic: "Emergency", tag: "STATIC GK · POLITY", topicKey: "static:pol", source: "typed", status: "live" },
  { id: "2391", text: "Wular Lake is fed mainly by which river?", options: ["Jhelum", "Chenab", "Indus", "Tawi"], correct: 0, why: "", area: "jk", subject: "Geography", topic: "Lakes", tag: "J&K GK · GEOGRAPHY", topicKey: "jk:geo", source: "ai", status: "held", flag: "NO SOURCE FOUND", flagNote: "The bank has no question that mentions what feeds Wular Lake. Check it against a book you trust." },
  { id: "2402", text: "The Hemis festival is held in which region?", options: ["Kashmir valley", "Jammu", "Ladakh", "Kishtwar"], correct: 2, why: "The Hemis festival is held at Hemis Monastery in Ladakh.", area: "jk", subject: "Ladakh GK", topic: "Festivals", tag: "LADAKH GK · FESTIVALS", topicKey: "jk:cul", source: "pdf", status: "draft" },
  { id: "1960", text: "The Chenab rail bridge stands in which district?", options: ["Ramban", "Reasi", "Udhampur", "Doda"], correct: 1, why: "The Chenab rail bridge is in Reasi district, on the Udhampur–Srinagar–Baramulla rail link.", area: "ca", subject: "Current affairs", topic: "Rail", tag: "CURRENT AFFAIRS · J&K", topicKey: null, source: "typed", status: "live" },
  { id: "0733", text: "The Mughal Road crosses the Pir Panjal range at which pass?", options: ["Banihal Pass", "Pir Ki Gali", "Zoji La", "Sinthan Top"], correct: 1, why: "The Mughal Road crosses the Pir Panjal at Pir Ki Gali.", area: "jk", subject: "Geography", topic: "Passes", tag: "J&K GK · GEOGRAPHY", topicKey: "jk:geo", source: "typed", status: "live" },
];

/** Loads the starting content into whatever database DATABASE_URL points at. Tests call this too. */
export async function seed(log: (line: string) => void = () => {}) {
  const rows = allQuestions();
  for (const extra of ADMIN_EXTRA) {
    if (!rows.some((r) => plain(r.text) === plain(extra.text))) rows.push(extra);
  }
  await db.insert(questions).values(rows).onConflictDoNothing();
  log(`questions: ${rows.length} in the starting bank`);

  await db.insert(exams).values([...EXAMS, "Other"].map((name) => ({ name }))).onConflictDoNothing();
  log(`exams: ${EXAMS.length + 1}`);

  await db.insert(settings).values({ key: "ai", value: DEFAULT_AI }).onConflictDoNothing();

  const live = await db.select({ id: questions.id, area: questions.area, topicKey: questions.topicKey }).from(questions).where(sql`status = 'live'`);
  let made = 0;
  for (const [i, plan] of MOCK_PLANS.entries()) {
    const paper = buildMockPaper(plan, live, i);
    if (!paper) continue;
    const res = await db.insert(mocks).values({ ...paper, position: i }).onConflictDoNothing().returning({ id: mocks.id });
    made += res.length;
  }
  log(`mocks: ${made} new`);
}

// `npm run db:seed` runs this file directly; tests import `seed` instead.
if (/[\\/]scripts[\\/]seed\.ts$/.test(process.argv[1] ?? "")) {
  seed(console.log)
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
