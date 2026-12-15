"use client";

import Link from "next/link";
import { useState } from "react";
import Gate from "@/components/Gate";
import { AppNav, SiteFooter } from "@/components/site";
import { ArrowCircle, Chinu } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { SavedQuestion } from "@/lib/types";
import { useBookmarks } from "@/lib/user";

type Subject = SavedQuestion["subject"];
type Filter = "all" | Subject;

const FILTERS: [Filter, string][] = [["all", "all"], ["jk", "J&K GK"], ["static", "Static GK"], ["ca", "Current Affairs"], ["reasoning", "Reasoning"], ["english", "English"]];
const TAG: Record<Subject, { label: string; bg: string }> = {
  jk: { label: "J&K GK", bg: "#FF8AD1" },
  static: { label: "STATIC GK", bg: "#7CF0FF" },
  ca: { label: "CURRENT AFFAIRS", bg: "#D4FF3F" },
  reasoning: { label: "REASONING", bg: "#B9A6FF" },
  english: { label: "ENGLISH", bg: "#FFB443" },
};
const TILTS = ["", "rotate-[0.8deg]", "-rotate-[0.6deg]"];

export default function SavedView() {
  return <Gate fallback={<div className="min-h-screen bg-cream" aria-busy="true" />}>{() => <Saved />}</Gate>;
}

function Saved() {
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [showAll, setShowAll] = useState(false);
  // The list as it was when the page opened: cards removed during this visit stay on screen (faded) so they can be saved again.
  const { data } = useApi<{ saved: SavedQuestion[] }>("/api/bookmarks");
  const { isSaved, setSaved, savedCount } = useBookmarks();

  const all = data?.saved ?? [];
  const present = new Set(all.map((c) => c.subject));
  const filters = FILTERS.filter(([id]) => id === "all" || id === "jk" || id === "static" || id === "ca" || present.has(id));
  const cards = all.filter((c) => filter === "all" || c.subject === filter);
  const quizIds = all.filter((c) => isSaved(c.id)).map((c) => c.id).slice(0, 60).join(",");

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <div className="bg-ink">
        <AppNav active="Saved" />
      </div>

      <header className="border-b-[3px] border-ink bg-lilac">
        <div className="page-wrap flex flex-wrap items-end justify-between gap-[26px] pt-10 pb-[46px]">
          <h1 className="flex flex-col">
            <span className="font-display text-[clamp(120px,15vw,230px)] leading-[0.78] font-extrabold tracking-[-0.08em]">saved.</span>
            <span className="mt-2.5 font-serif text-[clamp(34px,3.8vw,58px)] leading-[1.05] font-normal italic">the questions worth a second look.</span>
          </h1>
          <div className="flex items-end gap-3">
            <div className="flex flex-col rounded-3xl border-[3px] border-ink bg-white px-[18px] py-3.5 shadow-[4px_4px_0_#0B0B0F]" aria-live="polite">
              <span className="font-display text-5xl leading-none font-extrabold tracking-[-0.05em]">{savedCount}</span>
              <span className="text-[13px] font-extrabold">saved questions</span>
            </div>
            <Chinu width={92} fill="#D4FF3F" mood="big" className="anim-wiggle" />
          </div>
        </div>
      </header>

      <section className="page-wrap flex flex-col gap-6 pt-9 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <div role="group" aria-label="Filter by subject" className="flex flex-wrap gap-2">
            {filters.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`min-h-[46px] cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-[15px] font-extrabold ${filter === id ? "-rotate-2 bg-ink text-white" : "bg-white"}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-pressed={showAll}
              onClick={() => { setShowAll(!showAll); setOpen({}); }}
              className={`min-h-[50px] cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-[15px] font-extrabold ${showAll ? "bg-lime" : "bg-white"}`}
            >
              {showAll ? "hide all answers" : "show all answers"}
            </button>
            {quizIds && (
              <Link href={`/quiz?mode=saved&ids=${quizIds}`} className="flex min-h-[50px] items-center gap-2.5 rounded-full bg-ink pr-[7px] pl-5 font-display text-[17px] font-extrabold text-lime">
                quiz me on these <ArrowCircle size={38} bg="#D4FF3F" color="#0B0B0F" />
              </Link>
            )}
          </div>
        </div>
        <p className="font-serif text-2xl italic">flashcard mode: tap a card to flip it. answer it in your head first. no cheating.</p>

        {!data && <p className="font-serif text-[28px] italic" aria-busy="true">loading your saved questions…</p>}
        {data && cards.length === 0 && (
          <p className="rounded-[28px] border-[3px] border-dashed border-ink bg-white px-6 py-8 text-center font-serif text-[28px] italic">
            nothing saved here yet. tap the bookmark on any quiz question.
          </p>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-5">
          {cards.map((c, i) => {
            const isOpen = showAll || !!open[c.id];
            const gone = !isSaved(c.id);
            return (
              <article key={c.id} className={`flex min-h-[250px] flex-col gap-3.5 rounded-[28px] border-[3px] border-ink bg-white p-5 transition-opacity ${gone ? "opacity-40" : "shadow-hard"} ${TILTS[i % 3]}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold tracking-[0.08em]" style={{ background: TAG[c.subject].bg }}>{TAG[c.subject].label}</span>
                  <button
                    type="button"
                    aria-pressed={!gone}
                    aria-label={gone ? "Save again" : "Remove from saved"}
                    onClick={() => void setSaved(c.id, gone)}
                    className="flex size-11 cursor-pointer items-center justify-center"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill={gone ? "none" : "#0B0B0F"} stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
                  </button>
                </div>
                <h2 className="font-display text-[22px] leading-[1.15] font-extrabold tracking-[-0.02em]">{c.q}</h2>
                {isOpen && (
                  <div className="anim-in flex flex-col gap-1 rounded-[18px] bg-ink px-4 py-3.5 text-white">
                    {c.a && <span className="font-display text-[22px] font-extrabold text-lime">{c.a}</span>}
                    <span className="text-sm leading-normal text-zinc-300">{c.why}</span>
                  </div>
                )}
                <div className="mt-auto flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-600">{c.when}</span>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => { setShowAll(false); setOpen((o) => ({ ...o, [c.id]: !isOpen })); }}
                    className={`min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-4 text-sm font-extrabold ${isOpen ? "bg-white" : "bg-lime"}`}
                  >
                    {isOpen ? "hide answer" : "flip"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        <p className="text-[13px] text-zinc-600">Unsaved cards fade out and leave the list next time you open this page.</p>
      </section>

      <SiteFooter />
    </div>
  );
}
