"use client";

import Link from "next/link";
import { noteHref, type Area } from "@/data/notes-index";
import { useLearned } from "@/lib/user";

type Topic = { id: string; color: string; subs: readonly string[] };

const ROW = "flex items-center gap-3.5 rounded-[18px] border-[1.5px] border-zinc-700 bg-zinc-900 px-4 py-3.5 hover:border-zinc-400";

/** The first note in a topic not yet marked as learned, or the first note if all are. */
export function useNextNote(area: Area, topic: Topic) {
  const { isLearned } = useLearned();
  const hrefs = topic.subs.map((s) => noteHref(area, topic.id, s));
  return hrefs.find((h) => !isLearned(h)) ?? hrefs[0];
}

/** How much of each topic's notes the student has marked learned, in percent. Null when signed out. */
export function useLearnedShare(area: Area) {
  const { isLearned, signedIn } = useLearned();
  return (topic: Topic) => {
    if (!signedIn || !topic.subs.length) return null;
    const done = topic.subs.filter((s) => isLearned(noteHref(area, topic.id, s))).length;
    return Math.round((done / topic.subs.length) * 100);
  };
}

/** The subtopic list on a topic page; every row opens its notes. */
export default function TopicNotes({ area, topic, accent }: { area: Area; topic: Topic; accent: string }) {
  const { isLearned } = useLearned();
  return (
    <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-2.5">
      {topic.subs.map((s) => {
        const href = noteHref(area, topic.id, s);
        const done = isLearned(href);
        return (
          <Link key={s} href={href} className={ROW}>
            <span className="size-3 shrink-0 rounded-full" style={{ background: topic.color }} />
            <span className="flex-1 text-[17px] font-bold">{s}</span>
            <span className="text-xs font-extrabold tracking-[0.08em]" style={{ color: accent }}>{done ? "LEARNED ✓" : "NOTES"}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A1A1AA" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </Link>
        );
      })}
    </div>
  );
}
