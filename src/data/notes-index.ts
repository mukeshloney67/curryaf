/**
 * Where every topic note lives. Light on purpose: the topic pages, search and reports import this,
 * while the notes themselves stay in notes-jk.ts and notes-static.ts and only load on a notes page.
 */
import { JK_TOPICS, STATIC_TOPICS } from "./sample";

export type Area = "jk" | "static";

/** One topic note. The notes for each area are keyed by the subtopic's exact title. */
export type NoteBody = {
  /** Big lowercase title, e.g. "the passes." */
  headline: string;
  /** Serif line under the title. */
  dek: string;
  intro: string;
  table: { cols: [string, string, string]; rows: [string, string, string][] };
  /** Short sections; the exam trap sits after the second one. */
  sections: [heading: string, text: string][];
  trap: string;
  cheat: string;
  check: { q: string; opts: [string, string, string, string]; answer: number; why: string };
  /** Practice topic, when it isn't the note's title. */
  practice?: string;
  /** Extra chip in the header. */
  badge?: string;
  mins?: number;
};
type Topic = (typeof JK_TOPICS)[number];

export const AREAS: Record<Area, { base: string; label: string; topics: readonly Topic[]; slugs: Record<string, string>; practice?: "static" }> = {
  jk: {
    base: "/jk-gk",
    label: "J&K GK",
    topics: JK_TOPICS,
    slugs: { anc: "history", dog: "dogra-rule", pol: "polity", geo: "geography", eco: "economy", cul: "culture", per: "personalities", mon: "monuments", flo: "flora-fauna" },
  },
  static: {
    base: "/static-gk",
    label: "Static GK",
    topics: STATIC_TOPICS,
    slugs: { anc: "ancient-india", med: "medieval-india", mod: "modern-india", pol: "polity", geo: "indian-geography", wgeo: "world-geography", eco: "economy", sci: "science", art: "art-culture", misc: "misc" },
    practice: "static",
  },
};

/** "Passes: Zoji La, Banihal" → "passes", "Lal Ded (Lalleshwari)" → "lal-ded". */
export const noteSlug = (title: string) =>
  title
    .split(/[:(,]/)[0]
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export const noteHref = (area: Area, topicId: string, title: string) => `${AREAS[area].base}/${AREAS[area].slugs[topicId]}/${noteSlug(title)}`;

/** Every note, in reading order. */
export const ALL_NOTES = (Object.keys(AREAS) as Area[]).flatMap((area) =>
  AREAS[area].topics.flatMap((topic) => topic.subs.map((title) => ({ area, topic, title, href: noteHref(area, topic.id, title) }))),
);

/** Finds the note a URL points at, with its neighbours in the same topic. */
export function locate(area: Area, topicSlug: string, slug: string) {
  const { topics, slugs } = AREAS[area];
  const topic = topics.find((t) => slugs[t.id] === topicSlug);
  const at = topic ? topic.subs.findIndex((s) => noteSlug(s) === slug) : -1;
  if (!topic || at < 0) return null;
  const link = (i: number) => (i < 0 || i >= topic.subs.length ? null : { title: topic.subs[i], href: noteHref(area, topic.id, topic.subs[i]) });
  return { topic, title: topic.subs[at], prev: link(at - 1), next: link(at + 1), chapters: topic.subs.map((_, i) => link(i)!) };
}

const STEM = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
const SMALL = new Set(["the", "and", "of", "in", "jk", "j", "k", "a", "to", "their", "india", "indian"]);
const stems = (s: string) => new Set(s.split(/[\s:,&()–-]+/).filter((w) => w.length > 2 && !SMALL.has(w.toLowerCase())).map(STEM));

/** The note that best matches a free-text topic, e.g. a weak spot someone typed. */
export function bestNote(text: string, subject?: string) {
  const want = stems(text);
  let best: { href: string; title: string; score: number } | null = null;
  for (const n of ALL_NOTES) {
    if (subject === "static" && n.area !== "static") continue;
    if (subject === "jk" && n.area !== "jk") continue;
    const have = stems(`${n.title} ${n.topic.name}`);
    const score = [...want].filter((w) => have.has(w)).length;
    if (score > 0 && (!best || score > best.score)) best = { href: n.href, title: n.title, score };
  }
  return best;
}
