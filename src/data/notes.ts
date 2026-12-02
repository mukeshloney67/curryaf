/** All topic notes. Server-only in practice: imported by the notes routes, which pass one note to the page. */
import { AREAS, locate, noteSlug, type Area, type NoteBody } from "./notes-index";
import { JK_NOTES } from "./notes-jk";
import { STATIC_NOTES_1 } from "./notes-static-1";
import { STATIC_NOTES_2 } from "./notes-static-2";

const NOTES: Record<Area, Record<string, NoteBody>> = { jk: JK_NOTES, static: { ...STATIC_NOTES_1, ...STATIC_NOTES_2 } };

/** Every topic/note pair for an area. Fails the build if a subtopic has no note. */
export function noteParams(area: Area) {
  const { topics, slugs } = AREAS[area];
  return topics.flatMap((t) =>
    t.subs.map((title) => {
      if (!NOTES[area][title]) throw new Error(`No note written for “${title}” (${area})`);
      return { topic: slugs[t.id], note: noteSlug(title) };
    }),
  );
}

export function getNote(area: Area, topicSlug: string, slug: string) {
  const place = locate(area, topicSlug, slug);
  const body = place && NOTES[area][place.title];
  return place && body ? { ...place, body } : null;
}
