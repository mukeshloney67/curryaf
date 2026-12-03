/**
 * Every question the preview build has, in one place, so the daily drop, practice sets,
 * the mock exam, saved questions and "fix my mistakes" all draw from the same bank.
 * Replaced by the content database later.
 */
import { DAILY_QUIZ, SAVED_QUESTIONS, STATIC_QUIZ, type Question, type SavedQ } from "./sample";
import { GROUPS, scoreGroup, type Key, type MockQuestion } from "./weakspot-bank";

const COLORS = ["#FF6A2B", "#2F5BFF", "#FF8AD1", "#B9A6FF", "#7CF0FF", "#FFB443"];
const KEYS: Key[] = ["a", "b", "c", "d"];

function make(savedId: string | number, tag: string, text: string, opts: Question["opts"], correct: Key, why: string, i = 0): Question {
  // "Ask chinu" rules out one wrong option, the last one so it adds to what 50/50 removes.
  const wrong = opts[KEYS.indexOf([...KEYS].reverse().find((k) => k !== correct)!)];
  return { savedId, tag, text, opts, correct, why, bg: COLORS[i % COLORS.length], hint: `psst… it's not “${wrong}”.` };
}

export const answerOf = (q: Pick<Question, "opts" | "correct">) => q.opts[KEYS.indexOf(q.correct)];

/* ── Weak spot groups, in quiz shape ─────────────────────────────── */

const fromGroup = (q: MockQuestion | (typeof GROUPS)[number]["qs"][number], id: string, label: string, i: number) =>
  make(id, `${label} · ${q.part.toUpperCase()}`, q.text, q.opts, q.correct, q.why, i);

const GROUPED = GROUPS.map((g) => ({ ...g, quiz: g.qs.map((q, i) => fromGroup(q, `${g.id}-${i}`, g.label, i)) }));

const grouped = (id: string) => GROUPED.flatMap((g) => g.quiz).find((q) => q.savedId === id)!;

/* ── Daily drop: 15 questions ─────────────────────────────────────── */

export const DAILY_SET: Question[] = [
  ...DAILY_QUIZ,
  make(3, "J&K GK · GEOGRAPHY", "Wular Lake lies mainly in which district?", ["Baramulla", "Bandipora", "Ganderbal", "Srinagar"], "b", "Wular Lake is in Bandipora district. The Jhelum flows through it.", 4),
  make("daily-lalded", "J&K GK · PERSONALITIES", "Lal Ded, the 14th-century mystic poet, is also known as?", ["Habba Khatoon", "Lalleshwari", "Arnimal", "Rupa Bhawani"], "b", "Lal Ded is also called Lalleshwari. Her short verses are known as vakhs.", 5),
  make(2, "J&K GK · POLITY", "On which date did Jammu & Kashmir become a Union Territory?", ["5 August 2019", "9 August 2019", "31 October 2019", "26 January 2020"], "c", "Article 370 was abrogated in August 2019; the Union Territory came into existence on 31 October 2019 under the Reorganisation Act.", 0),
  make("daily-martand", "J&K GK · MONUMENTS", "The Martand Sun Temple is in which district?", ["Anantnag", "Pulwama", "Baramulla", "Kulgam"], "a", "Martand, built under Lalitaditya Muktapida in the 8th century, is in Anantnag district.", 1),
  STATIC_QUIZ[1],
  { ...grouped("consti-1"), tag: "STATIC GK · POLITY" },
  { ...grouped("passes-4"), tag: "J&K GK · GEOGRAPHY" },
  { ...grouped("mughal-0"), tag: "J&K GK · MONUMENTS" },
  { ...grouped("dogra-9"), tag: "J&K GK · HISTORY" },
  { ...grouped("water-4"), tag: "J&K GK · GEOGRAPHY" },
  { ...grouped("shrines-2"), tag: "J&K GK · MONUMENTS" },
];

/* ── Mock exam paper: four sections of 10 ─────────────────────────── */

const section = (name: string, list: Question[]) =>
  list.map((q) => ({ ...q, tag: `${name} · ${q.tag.split(" · ").pop()}` }));

const reasoning = (id: number, kind: string, text: string, opts: Question["opts"], correct: Key, why: string) =>
  make(`rs-${id}`, `REASONING · ${kind}`, text, opts, correct, why, id);

const english = (id: number, kind: string, text: string, opts: Question["opts"], correct: Key, why: string) =>
  make(`en-${id}`, `ENGLISH · ${kind}`, text, opts, correct, why, id);

const REASONING: Question[] = [
  reasoning(1, "SERIES", "Find the next number in the series: 2, 6, 12, 20, 30, ?", ["40", "42", "44", "36"], "b", "The gaps are 4, 6, 8, 10, so the next gap is 12: 30 + 12 = 42."),
  reasoning(2, "ANALOGY", "Book is to Reading as Fork is to ?", ["Drawing", "Writing", "Eating", "Stirring"], "c", "A book is used for reading; a fork is used for eating."),
  reasoning(3, "SERIES", "Find the next number: 3, 9, 27, 81, ?", ["162", "243", "216", "324"], "b", "Each term is three times the one before: 81 × 3 = 243."),
  reasoning(4, "CODING", "If CAT is coded as DBU, how is DOG coded?", ["EPH", "CNF", "EOH", "FQI"], "a", "Every letter moves one step forward: D→E, O→P, G→H."),
  reasoning(5, "ODD ONE OUT", "Which one is the odd one out?", ["Square", "Triangle", "Rectangle", "Cube"], "d", "A cube is a solid; the others are flat shapes."),
  reasoning(6, "DIRECTION", "A man walks 3 km north, then 4 km east. How far is he from the start?", ["5 km", "7 km", "1 km", "12 km"], "a", "The two legs are at right angles, so the distance is √(9 + 16) = 5 km."),
  reasoning(7, "CALENDAR", "If today is Monday, what day will it be 10 days from now?", ["Wednesday", "Thursday", "Friday", "Saturday"], "b", "10 days is one week plus 3 days. Monday + 3 is Thursday."),
  reasoning(8, "BLOOD RELATIONS", "Pointing to a girl, Ravi says, “She is the daughter of my mother's only son.” How is the girl related to Ravi?", ["Sister", "Niece", "Daughter", "Cousin"], "c", "His mother's only son is Ravi himself, so the girl is his daughter."),
  reasoning(9, "SERIES", "Find the missing number: 1, 4, 9, 16, ?, 36", ["20", "24", "25", "30"], "c", "These are squares: 1², 2², 3², 4², 5², 6²."),
  reasoning(10, "ANALOGY", "Doctor is to Hospital as Teacher is to ?", ["Book", "School", "Student", "Lesson"], "b", "A doctor works in a hospital; a teacher works in a school."),
];

const ENGLISH: Question[] = [
  english(1, "VOCABULARY", "Choose the word closest in meaning to “Candid”.", ["Frank", "Secretive", "Cunning", "Timid"], "a", "Candid means open and honest, in other words frank."),
  english(2, "ANTONYM", "Choose the word opposite in meaning to “Scarce”.", ["Rare", "Plentiful", "Small", "Costly"], "b", "Scarce means in short supply; the opposite is plentiful."),
  english(3, "SPELLING", "Choose the correctly spelt word.", ["Accomodate", "Accommodate", "Acommodate", "Accommadate"], "b", "Accommodate has a double c and a double m."),
  english(4, "PREPOSITION", "Fill in the blank: She has been living in Srinagar ___ 2015.", ["for", "since", "from", "at"], "b", "“Since” goes with a point in time; “for” goes with a length of time."),
  english(5, "PLURAL", "Choose the plural of “criterion”.", ["criterions", "criterias", "criteria", "criterion"], "c", "Criterion is a Greek-origin word whose plural is criteria."),
  english(6, "SYNONYM", "Choose the word closest in meaning to “Abundant”.", ["Plentiful", "Rare", "Empty", "Weak"], "a", "Abundant means more than enough, or plentiful."),
  english(7, "AGREEMENT", "Fill in the blank: Neither of the boys ___ present.", ["were", "are", "was", "have been"], "c", "“Neither of” takes a singular verb in formal English."),
  english(8, "IDIOM", "What does the idiom “once in a blue moon” mean?", ["Very often", "Very rarely", "At night", "Every month"], "b", "It describes something that happens very rarely."),
  english(9, "ANTONYM", "Choose the word opposite in meaning to “Ancient”.", ["Old", "Modern", "Historic", "Antique"], "b", "Ancient means very old; modern is its opposite."),
  english(10, "VOICE", "Change to passive voice: “He writes a letter.”", ["A letter is written by him.", "A letter was written by him.", "A letter is being written by him.", "A letter has been written by him."], "a", "Simple present active becomes is/are + past participle."),
];

export const EXAM_PAPER: Question[] = [
  ...section("GENERAL AWARENESS", [
    STATIC_QUIZ[0], STATIC_QUIZ[1], STATIC_QUIZ[2],
    ...["consti-1", "consti-3", "consti-4", "consti-5", "consti-7", "dams-0", "dams-1"].map(grouped),
  ]),
  ...section("J&K GK", [
    DAILY_QUIZ[1], DAILY_SET[4],
    ...["dogra-9", "dogra-11", "water-4", "water-5", "passes-0", "passes-4", "shrines-2", "shrines-0"].map(grouped),
  ]),
  ...REASONING,
  ...ENGLISH,
];

/* ── Lookup ───────────────────────────────────────────────────────── */

const ALL = new Map<string, Question>();
// Later entries don't override earlier ones, so the designed wording wins.
for (const q of [...DAILY_SET, ...STATIC_QUIZ, ...GROUPED.flatMap((g) => g.quiz), ...REASONING, ...ENGLISH]) {
  if (!ALL.has(String(q.savedId))) ALL.set(String(q.savedId), q);
}

export const questionsById = (ids: (string | number)[]) =>
  ids.map((id) => ALL.get(String(id))).filter((q): q is Question => !!q);

/* ── Practice sets ────────────────────────────────────────────────── */

const MIN_SET = 5;

export type PracticeSubject = "jk" | "static";

/** Turns a page's topic name into words the bank's groups are listed under. */
function searchWords(topic: string, subject: PracticeSubject) {
  // "India" is in half the static topic names, so it says nothing about which one is meant.
  let t = topic.replace(/\bindian?\b/gi, " ");
  if (/geograph/i.test(t)) t += subject === "jk" ? " lake pass" : " dam river";
  if (/monument|places/i.test(t)) t += " mughal shrine";
  if (/personalit/i.test(t)) t += " saint";
  if (subject === "jk" && /history/i.test(t)) t += " dogra";
  return t;
}

/**
 * Questions for a topic: the ones that match its words, topped up from the same subject
 * when the bank runs short. `note` says so, so nobody thinks the filler is on topic.
 */
export function practiceSet(topic: string | null, subject: PracticeSubject, max = 20): { questions: Question[]; note: string } {
  const pool = subject === "static"
    ? [...STATIC_QUIZ, ...GROUPED.filter((g) => g.subject === "static").flatMap((g) => g.quiz)]
    : [...DAILY_SET.filter((q) => q.tag.startsWith("J&K")), ...GROUPED.filter((g) => g.subject === "jk").flatMap((g) => g.quiz)];
  // The same fact can sit in two lists; keep one copy of each question.
  const unique = [...new Map(pool.map((q) => [q.text, q])).values()];
  const name = subject === "static" ? "Static GK" : "J&K GK";

  const words = topic ? searchWords(topic, subject) : "";
  const scored = topic ? GROUPED.filter((g) => g.subject === subject).map((g) => ({ g, s: scoreGroup(g, words) })) : [];
  const best = Math.max(0, ...scored.map((x) => x.s));
  const matched = best > 0 ? scored.filter((x) => x.s === best).flatMap((x) => x.g.quiz) : [];
  const filler = unique.filter((q) => !matched.some((m) => m.text === q.text));
  const questions = (matched.length >= MIN_SET ? matched : [...matched, ...filler]).slice(0, matched.length >= MIN_SET ? max : topic ? 10 : max);

  let note = "Sample questions for now. The full sets arrive with the content database.";
  if (topic && matched.length === 0) note = `The sample bank has nothing on “${topic}” yet, so this is a mixed ${name} set.`;
  else if (topic && matched.length < MIN_SET) note = `The sample bank has only ${matched.length} on this topic, so the rest are mixed ${name}.`;
  return { questions, note };
}

/* ── Everything that can be bookmarked ───────────────────────────── */

const STARTER_IDS = new Set(SAVED_QUESTIONS.map((q) => String(q.id)));

export const SAVABLE_QUESTIONS: SavedQ[] = [
  ...SAVED_QUESTIONS,
  ...[...ALL.values()]
    .filter((q) => !STARTER_IDS.has(String(q.savedId)))
    .map((q): SavedQ => ({
      id: q.savedId,
      subject: /^(J&K|DOGRA|MUGHAL|SHRINES)/.test(q.tag) ? "jk" : "static",
      q: q.text,
      a: answerOf(q),
      why: q.why,
      when: "saved by you",
    })),
];
