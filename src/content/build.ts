/**
 * Turns the starting library (library.ts) and unit plan (curriculum.ts) into database rows:
 * items, units and lessons with real steps. Used by the seed script. Each lesson draws on the
 * accent's words, expressions, clips and scenarios in rotation, so neighbouring lessons differ.
 */
import type { AccentId } from "@/design/accents";
import { ACCENTS } from "@/design/accents";
import type { LessonStep } from "@/server/db/schema";
import { kindFor, PLUS_LESSONS, UNIT_SEEDS, type LessonKind } from "./curriculum";
import { CLIPS, COMPARISONS, EXPRESSIONS, GRAMMAR, PRONUNCIATION, SCENARIOS, WORDS, type Clip, type Expression, type GrammarItem, type PronItem, type Scenario, type Word } from "./library";

export type ItemType = "word" | "phrase" | "sound" | "clip" | "scenario" | "grammar" | "comparison";

export const itemId = (type: ItemType, slug: string) => `${type}:${slug}`;

export type ItemRow = { id: string; type: ItemType; accent: AccentId | null; title: string; data: Record<string, unknown>; plus: boolean; position: number };

/** Every library entry as an `items` row. The id and accent move to their own columns. */
export function itemRows(): ItemRow[] {
  const rows: ItemRow[] = [];
  const push = (type: ItemType, slug: string, accent: AccentId | null, title: string, data: object, plus = false) => {
    const { id: _id, accent: _accent, ...rest } = data as Record<string, unknown>;
    rows.push({ id: itemId(type, slug), type, accent, title, data: rest, plus, position: rows.filter((r) => r.type === type).length });
  };
  WORDS.forEach((w) => push("word", w.id, w.accent, w.word, w));
  EXPRESSIONS.forEach((e) => push("phrase", e.id, e.accent, e.text, e));
  PRONUNCIATION.forEach((p) => push("sound", p.id, null, p.word, p));
  CLIPS.forEach((c) => push("clip", c.id, c.accent, c.title, c));
  SCENARIOS.forEach((s) => {
    const { locked, ...rest } = s;
    push("scenario", s.id, s.accent, s.title, rest, !!locked);
  });
  GRAMMAR.forEach((g) => push("grammar", g.id, null, g.topic, g));
  COMPARISONS.forEach((c) => push("comparison", c.id, null, c.idea, c));
  return rows;
}

/* ── Lessons ──────────────────────────────────────────────────────── */

/** Cycles through a pool, so each call hands out the next few entries. */
function rotor<T>(pool: T[]) {
  let i = 0;
  return (n = 1): T[] => {
    if (!pool.length) return [];
    const out: T[] = [];
    for (let k = 0; k < n; k++) out.push(pool[(i + k) % pool.length]);
    i += n;
    return out;
  };
}

/** Puts the right answer at a position that varies by lesson, keeping the others in order. */
function placed(right: string, wrong: string[], at: number) {
  const opts = wrong.filter((w) => w !== right).slice(0, 2);
  const pos = at % (opts.length + 1);
  opts.splice(pos, 0, right);
  return { options: opts, answer: pos };
}

const wid = (w: Word) => itemId("word", w.id);
const pid = (p: Expression) => itemId("phrase", p.id);

function meaningOf(w: Word, others: Word[], at: number): LessonStep {
  const { options, answer } = placed(w.meaning, others.map((o) => o.meaning), at);
  return { t: "choice", item: wid(w), prompt: `What does “${w.word}” mean?`, options, answer, why: `“${w.example}”` };
}

function phraseMeaning(p: Expression, others: Expression[], at: number): LessonStep {
  const { options, answer } = placed(p.meaning, others.map((o) => o.meaning), at);
  return { t: "choice", item: pid(p), prompt: `What does “${p.text}” mean?`, options, answer, why: `“${p.example}”` };
}

function phraseWhen(p: Expression, others: Expression[], at: number): LessonStep {
  const { options, answer } = placed(p.when, others.map((o) => o.when), at);
  return { t: "choice", item: pid(p), prompt: `When would you say “${p.text}”?`, options, answer, why: `“${p.example}”` };
}

function clipText(c: Clip) {
  return c.lines.map((l) => l.text).join(" ");
}

function listenOf(c: Clip, n: number): LessonStep | null {
  const q = c.questions.filter((x) => x.kind === "choice")[n];
  if (!q || q.kind !== "choice") return null;
  return { t: "listen", item: itemId("clip", c.id), text: clipText(c), prompt: q.prompt, options: q.options, answer: q.answer, why: q.why };
}

function gapOf(c: Clip): LessonStep | null {
  const q = c.questions.find((x) => x.kind === "gap");
  if (!q || q.kind !== "gap") return null;
  return { t: "gap", item: itemId("clip", c.id), before: q.before, after: q.after, options: q.options, answer: q.answer, why: q.why };
}

function grammarOf(g: GrammarItem): LessonStep {
  return { t: "choice", item: itemId("grammar", g.id), prompt: g.prompt, options: g.options, answer: g.answer, why: g.why };
}

const syllableSpell = (syl: string[], stress: number) => syl.map((s, i) => (i === stress ? s.toUpperCase() : s)).join("-");

function stressOf(s: PronItem, accent: AccentId): LessonStep | null {
  const v = s[accent];
  if (v.syllables.length < 2) return null;
  const options = v.syllables.map((_, i) => syllableSpell(v.syllables, i));
  return { t: "choice", item: itemId("sound", s.id), prompt: `Where does the stress fall in “${s.word}” in ${ACCENTS[accent].long}?`, options, answer: v.stress, why: s.tip };
}

function soundCompare(s: PronItem, accent: AccentId): LessonStep | null {
  const spells = [s.uk.respell, s.us.respell, s.au.respell];
  if (new Set(spells).size < 3) return stressOf(s, accent);
  return { t: "choice", item: itemId("sound", s.id), prompt: `Which is the ${ACCENTS[accent].name} way to say “${s.word}”?`, options: spells, answer: ["uk", "us", "au"].indexOf(accent), why: s.tip };
}

function scenarioChoice(sc: Scenario, turnIdx: number): LessonStep | null {
  // A choice needs at least two replies to pick from.
  const you = sc.turns.filter((t) => t.from === "you" && (t.options?.length ?? 0) >= 2);
  const turn = you[turnIdx];
  if (!turn?.options) return null;
  const at = sc.turns.indexOf(turn);
  const them = sc.turns[at - 1]?.text ?? "";
  const answer = Math.max(0, turn.options.findIndex((o) => o.best));
  return { t: "choice", item: itemId("scenario", sc.id), prompt: `${sc.partner.name}: “${them}” What do you say?`, options: turn.options.map((o) => o.text), answer, why: turn.options[answer].note ?? "" };
}

const speak = (text: string, meaning: string, item?: string): LessonStep => ({ t: "speak", item, text, meaning });

const compact = (steps: (LessonStep | null)[]) => steps.filter((s): s is LessonStep => !!s);

const MINUTES: Record<LessonKind, number> = { words: 4, listen: 5, sounds: 4, speak: 5, slang: 4, chat: 6, grammar: 4, check: 8 };
const AURA: Record<LessonKind, number> = { words: 20, listen: 20, sounds: 20, speak: 25, slang: 20, chat: 35, grammar: 20, check: 60 };

export type UnitRow = { id: string; accent: AccentId; position: number; title: string; blurb: string; stage: number };
export type LessonRow = {
  id: string; unitId: string; accent: AccentId; position: number; title: string; kind: LessonKind;
  minutes: number; aura: number; plus: boolean; summary: string; learn: string[]; steps: LessonStep[];
};

export function curriculumRows(): { units: UnitRow[]; lessons: LessonRow[] } {
  const units: UnitRow[] = [];
  const lessons: LessonRow[] = [];
  for (const accent of ["uk", "us", "au"] as AccentId[]) {
    const words = rotor(WORDS.filter((w) => w.accent === accent));
    const phrases = rotor(EXPRESSIONS.filter((e) => e.accent === accent));
    const clips = rotor(CLIPS.filter((c) => c.accent === accent));
    const scenarios = rotor(SCENARIOS.filter((s) => s.accent === accent && s.turns.some((t) => t.options?.length)));
    const grammar = rotor(GRAMMAR);
    const sounds = rotor(PRONUNCIATION);
    let n = 0;
    UNIT_SEEDS[accent].forEach((u, ui) => {
      const unitId = `${accent}-${ui + 1}`;
      units.push({ id: unitId, accent, position: ui + 1, title: u.title, blurb: u.blurb, stage: ui });
      u.lessons.forEach((title, li) => {
        const kind = kindFor(title, li);
        const at = n++;
        let steps: LessonStep[] = [];
        let learn: string[] = [];
        if (kind === "words") {
          const ws = words(4);
          const extra = words(1)[0];
          steps = compact([{ t: "intro" }, { t: "card", item: wid(ws[0]) }, { t: "card", item: wid(ws[1]) }, { t: "match", items: ws.map(wid), pairs: ws.map((w) => [w.word, w.meaning]) }, meaningOf(extra, ws, at), speak(ws[0].example, ws[0].meaning, wid(ws[0]))]);
          learn = [`New words: ${[...ws, extra].map((w) => w.word).join(", ")}`, `Say “${ws[0].example}” out loud`];
        } else if (kind === "slang") {
          const ps = phrases(4);
          steps = compact([{ t: "intro" }, { t: "card", item: pid(ps[0]) }, { t: "match", items: ps.map(pid), pairs: ps.map((p) => [p.text, p.meaning]) }, phraseWhen(ps[1], ps, at), phraseMeaning(ps[2], ps, at + 1), speak(ps[0].text, ps[0].meaning, pid(ps[0]))]);
          learn = [`Expressions: ${ps.map((p) => p.text).join(" · ")}`, "When each one fits, and when it doesn't"];
        } else if (kind === "listen") {
          const c = clips(1)[0];
          steps = compact([{ t: "intro" }, listenOf(c, 0), gapOf(c), listenOf(c, 1), speak(c.lines[Math.min(1, c.lines.length - 1)].text, `From “${c.title}”`, itemId("clip", c.id))]);
          learn = [`Listening: ${c.title} (${c.setting})`, "Catch the details at natural speed"];
        } else if (kind === "sounds") {
          const [s1, s2] = sounds(2);
          steps = compact([{ t: "intro" }, soundCompare(s1, accent), stressOf(s2, accent) ?? soundCompare(s2, accent), speak(s1.word, s1[accent].respell, itemId("sound", s1.id)), speak(s2.word, s2[accent].respell, itemId("sound", s2.id))]);
          learn = [`Sounds: “${s1.word}” (${s1.focus.toLowerCase()}) and “${s2.word}”`, `How ${ACCENTS[accent].name} speakers say them`];
        } else if (kind === "speak") {
          const ps = phrases(3);
          steps = compact([{ t: "intro" }, { t: "card", item: pid(ps[0]) }, speak(ps[0].text, ps[0].meaning, pid(ps[0])), speak(ps[1].text, ps[1].meaning, pid(ps[1])), phraseMeaning(ps[2], ps, at)]);
          learn = [`Say: ${ps.slice(0, 2).map((p) => `“${p.text}”`).join(" and ")}`, "Word-by-word feedback on how you sound"];
        } else if (kind === "chat") {
          const sc = scenarios(1)[0];
          if (sc) {
            const best = sc.turns.find((t) => t.from === "you")?.options?.find((o) => o.best);
            steps = compact([{ t: "intro" }, scenarioChoice(sc, 0), scenarioChoice(sc, 1), scenarioChoice(sc, 2), best ? speak(best.text, sc.goal, itemId("scenario", sc.id)) : null]);
            learn = [`Conversation: ${sc.title}`, `Goal: ${sc.goal}`];
          }
        } else if (kind === "grammar") {
          const gs = grammar(3);
          steps = compact([{ t: "intro" }, ...gs.map(grammarOf)]);
          learn = gs.map((g) => g.topic);
        } else {
          // Checkpoint: a bit of everything from the unit's themes.
          const c = clips(1)[0];
          const ws = words(4);
          const ps = phrases(3);
          steps = compact([{ t: "intro" }, listenOf(c, 0), { t: "match", items: ws.map(wid), pairs: ws.map((w) => [w.word, w.meaning]) }, phraseWhen(ps[0], ps, at), grammarOf(grammar(1)[0]), speak(ps[1].text, ps[1].meaning, pid(ps[1]))]);
          learn = ["A mix of listening, words, expressions and grammar", "Pass it to finish the unit"];
        }
        if (steps.length < 3) {
          // Too little to build from: fall back to a words lesson.
          const ws = words(4);
          steps = [{ t: "intro" }, { t: "match", items: ws.map(wid), pairs: ws.map((w) => [w.word, w.meaning]) }, meaningOf(ws[0], ws.slice(1), at), speak(ws[0].example, ws[0].meaning, wid(ws[0]))];
        }
        lessons.push({
          id: `${unitId}-${li + 1}`, unitId, accent, position: li + 1, title, kind,
          minutes: MINUTES[kind], aura: AURA[kind], plus: (PLUS_LESSONS[ui + 1] ?? []).includes(li + 1),
          summary: u.blurb, learn, steps,
        });
      });
    });
  }
  return { units, lessons };
}
