/** Shared server code for the two notes routes: /jk-gk/[topic]/[note] and /static-gk/[topic]/[note]. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NotesView from "@/components/NotesView";
import { getNote } from "@/data/notes";
import { AREAS, type Area } from "@/data/notes-index";

export type NoteParams = Promise<{ topic: string; note: string }>;

export async function noteMetadata(area: Area, params: NoteParams): Promise<Metadata> {
  const { topic, note } = await params;
  const n = getNote(area, topic, note);
  if (!n) return {};
  const intro = n.body.intro;
  return {
    title: `${n.title} · ${AREAS[area].label} notes`,
    description: intro.length > 160 ? `${intro.slice(0, 157).trimEnd()}…` : intro,
  };
}

export async function NotePage({ area, params }: { area: Area; params: NoteParams }) {
  const { topic, note } = await params;
  const n = getNote(area, topic, note);
  if (!n) notFound();
  const { base, label } = AREAS[area];
  return (
    <NotesView
      area={area}
      areaLabel={label}
      areaBase={base}
      topic={{ id: n.topic.id, name: n.topic.name, color: n.topic.color }}
      title={n.title}
      href={n.chapters.find((c) => c.title === n.title)!.href}
      body={n.body}
      chapters={n.chapters}
      prev={n.prev}
      next={n.next}
    />
  );
}
