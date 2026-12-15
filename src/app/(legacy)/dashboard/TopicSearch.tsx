"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ALL_NOTES } from "@/data/notes-index";
import { JK_TOPICS, STATIC_TOPICS } from "@/data/sample";

const TOPICS = [
  ...JK_TOPICS.map((t) => ({ ...t, subject: "J&K GK", href: `/jk-gk?topic=${t.id}#topic-detail` })),
  ...STATIC_TOPICS.map((t) => ({ ...t, subject: "Static GK", href: `/static-gk?topic=${t.id}#topic-detail` })),
];

/** Topics whose name matches, then individual notes whose title matches. */
function find(term: string) {
  const topics = TOPICS.filter((t) => `${t.name} ${t.short} ${t.subject}`.toLowerCase().includes(term)).map((t) => ({ key: t.href, href: t.href, title: t.name, note: t.subject }));
  const notes = ALL_NOTES.filter((n) => n.title.toLowerCase().includes(term)).map((n) => ({ key: n.href, href: n.href, title: n.title, note: `notes · ${n.topic.name}` }));
  return [...topics, ...notes].slice(0, 6);
}

/** The dashboard search box: type a topic, jump to it. */
export default function TopicSearch() {
  const router = useRouter();
  const [text, setText] = useState("");
  const term = text.trim().toLowerCase();
  const results = term ? find(term) : [];

  return (
    <form
      role="search"
      className="relative max-w-[520px] min-w-0 flex-[1_1_260px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (results[0]) router.push(results[0].href);
      }}
      onKeyDown={(e) => e.key === "Escape" && setText("")}
    >
      <label htmlFor="search" className="sr-only">Search topics</label>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A1A1AA" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true" className="absolute top-1/2 left-4 -translate-y-1/2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
      <input id="search" type="search" autoComplete="off" placeholder="search any topic, fr" value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-full border-[1.5px] border-zinc-700 bg-zinc-900 py-3 pr-4 pl-11 text-[15px] font-semibold text-white focus:outline-[3px] focus:outline-offset-2 focus:outline-lime" />
      {term && (
        <div className="absolute inset-x-0 top-[calc(100%+10px)] z-20 flex flex-col gap-1 rounded-[22px] border-[3px] border-white bg-zinc-900 p-2 shadow-[5px_5px_0_#D4FF3F]" aria-live="polite">
          {results.map((r) => (
            <Link key={r.key} href={r.href} className="flex flex-col rounded-2xl px-3.5 py-2.5 hover:bg-zinc-800 focus-visible:bg-zinc-800">
              <span className="text-[15px] font-extrabold">{r.title}</span>
              <span className="text-[13px] font-semibold text-zinc-400">{r.note}</span>
            </Link>
          ))}
          {results.length === 0 && <span className="px-3.5 py-2.5 text-sm font-bold text-zinc-300">no topic called “{text.trim()}” yet.</span>}
        </div>
      )}
    </form>
  );
}
