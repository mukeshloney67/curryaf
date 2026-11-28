"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteFooter, SiteNav } from "@/components/site";
import { Chinu } from "@/components/ui";
import { SAVABLE_QUESTIONS } from "@/data/bank";
import { PYQ_EXAMS, PYQ_TOPICS } from "@/data/sample";
import { practiceHref } from "@/lib/query";

const TOPIC_COLORS = ["#D4FF3F", "#FFFFFF", "#FF8AD1", "#B9A6FF", "#FFFFFF", "#D4FF3F", "#FF6A2B", "#FFFFFF"];

/** Sample question bank for search and "browse with answers" until real papers are loaded. */
const BANK = SAVABLE_QUESTIONS.filter((q) => !q.q.startsWith("["));

function Answers({ items }: { items: typeof BANK }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((x) => (
        <li key={x.id} className="rounded-[16px] border-2 border-ink bg-cream px-4 py-3 text-ink">
          <span className="block text-sm font-extrabold">{x.q}</span>
          <span className="mt-1 block text-sm leading-normal">
            <strong>{x.a}.</strong> {x.why}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function PYQView() {
  const [exam, setExam] = useState(PYQ_EXAMS[0]);
  const [browsing, setBrowsing] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const found = term ? BANK.filter((x) => `${x.q} ${x.a} ${x.why}`.toLowerCase().includes(term)) : [];

  const papers = [
    { title: `${exam} · Shift 1`, meta: "Full paper · timed replay available", score: "71%" },
    { title: `${exam} · Shift 2`, meta: "Full paper · timed replay available" },
    { title: `${exam} · Main paper`, meta: "Full paper · answers and explanations" },
    { title: `${exam} · Main paper`, meta: "Full paper · answers and explanations" },
  ];

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav />

      <div className="bg-ink text-white">
        <header className="page-wrap relative flex flex-wrap items-end justify-between gap-10 border-t-[1.5px] border-zinc-800 pt-[46px] pb-[60px]">
          <div className="flex min-w-0 flex-[1_1_600px] flex-col">
            <span className="font-serif text-[clamp(40px,5vw,76px)] leading-[0.95] italic">the exam has a pattern.</span>
            <h1 className="-ml-[0.03em] font-display text-[clamp(130px,17vw,270px)] leading-[0.78] font-extrabold tracking-[-0.085em] text-lime">PYQs</h1>
            <span className="self-end font-serif text-[clamp(40px,5vw,76px)] leading-[0.95] italic">show it.</span>
            <p className="mt-[22px] max-w-[560px] text-[19px] leading-normal text-zinc-300">
              Previous JKSSB papers, sorted by exam, year and topic. Solve them timed like the real thing, or browse with answers and explanations.
            </p>
          </div>
          <div className="relative flex min-w-0 flex-[1_1_380px] flex-col gap-2.5">
            <Chinu width={84} mood="grin" decorative className="anim-wiggle absolute right-1.5 -top-[94px]" />
            <label htmlFor="pyq-search" className="text-[15px] font-extrabold">search every past question</label>
            <div className="relative">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#52525B" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true" className="absolute top-1/2 left-5 -translate-y-1/2">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4-4" />
              </svg>
              <input
                id="pyq-search"
                type="search"
                placeholder="try “Zoji La” or “Article 370”"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-full border-[3px] border-white bg-white py-[18px] pr-5 pl-[52px] text-[17px] font-semibold text-ink focus:outline-[3px] focus:outline-offset-[3px] focus:outline-lime"
              />
            </div>
            {term && (
              <div className="flex max-h-[340px] flex-col gap-2 overflow-auto" aria-live="polite">
                <span className="text-[13px] font-bold text-zinc-300">
                  {found.length === 0 ? `nothing for “${search.trim()}” in the sample questions yet.` : `${found.length} found in the sample questions`}
                </span>
                <Answers items={found} />
              </div>
            )}
          </div>
        </header>
      </div>

      <section className="page-wrap pt-14 pb-10">
        <div role="group" aria-label="Exam" className="mb-7 flex flex-wrap items-center gap-2.5">
          <span className="mr-1.5 font-serif text-[28px] italic">pick the exam:</span>
          {PYQ_EXAMS.map((e) => {
            const on = exam === e;
            return (
              <button
                key={e}
                type="button"
                onClick={() => { setExam(e); setBrowsing(null); }}
                aria-pressed={on}
                className={`min-h-[46px] cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-[15px] font-extrabold ${on ? "-rotate-2 bg-ink text-lime shadow-[3px_3px_0_#FF8AD1]" : "bg-white text-ink"}`}
              >
                {e}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[2_1_600px] flex-col gap-3 rounded-[32px] border-[3px] border-ink bg-white p-6 shadow-hard">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-[34px] font-extrabold tracking-[-0.04em]">{exam} papers</h2>
              <span className="text-sm font-bold text-zinc-600">newest first</span>
            </div>
            {papers.map((p, i) => (
              <div key={i} className="flex flex-wrap items-center gap-3.5 rounded-[22px] border-[2.5px] border-ink px-[18px] py-4">
                <span className="min-w-[92px] font-display text-[34px] leading-none font-extrabold tracking-[-0.05em]">[Year]</span>
                <span className="flex flex-[1_1_200px] flex-col gap-0.5">
                  <span className="text-base font-extrabold">{p.title}</span>
                  <span className="text-[13px] font-semibold text-zinc-600">{p.meta}</span>
                </span>
                {p.score && <span className="rounded-full border-2 border-ink bg-lime px-3 py-1 text-[13px] font-extrabold">solved · {p.score}</span>}
                <span className="flex flex-wrap gap-2">
                  <Link href={`/exam?test=${encodeURIComponent(p.title)}`} className="flex min-h-11 items-center rounded-full bg-ink px-4 text-sm font-extrabold text-lime">solve timed</Link>
                  <button type="button" aria-expanded={browsing === i} onClick={() => setBrowsing(browsing === i ? null : i)} className={`flex min-h-11 cursor-pointer items-center rounded-full border-2 border-ink px-4 text-sm font-extrabold ${browsing === i ? "bg-lime" : ""}`}>
                    {browsing === i ? "hide answers" : "browse with answers"}
                  </button>
                </span>
                {browsing === i && (
                  <div className="anim-in flex w-full flex-col gap-2">
                    <span className="text-[13px] font-bold text-zinc-600">Sample questions. This paper&apos;s own questions load with the content database.</span>
                    <Answers items={BANK.slice(i * 4, i * 4 + 4)} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
            <div className="flex rotate-1 flex-col gap-2.5 rounded-[30px] border-[3px] border-ink bg-pink p-[22px]">
              <span className="text-xs font-extrabold tracking-[0.14em]">MOST REPEATED IN {exam.toUpperCase()}</span>
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="flex items-center gap-2.5 rounded-[14px] border-2 border-ink bg-white px-3 py-[9px]">
                  <span className="w-[22px] font-display text-lg font-extrabold">{n}</span>
                  <span className="flex-1 text-sm font-bold">[Topic]</span>
                  <span className="text-xs font-extrabold">[N] times</span>
                </div>
              ))}
              <span className="text-xs font-bold">Filled in from the content team&apos;s analysis of past papers.</span>
            </div>
            <div className="relative flex flex-col gap-2 rounded-[30px] bg-ink p-[22px] text-white">
              <span className="absolute -top-3.5 right-[18px] rotate-6 rounded-full border-[3px] border-ink bg-lime px-3 py-0.5 font-display text-[15px] font-extrabold text-ink">PRO</span>
              <span className="font-serif text-[30px] leading-none italic">every paper, unlocked</span>
              <span className="text-sm leading-normal text-zinc-300">Free gets sample papers. Pro opens the whole library with explanations.</span>
              <Link href="/pricing" className="mt-1 flex min-h-11 items-center self-start rounded-full border-2 border-white px-4 text-sm font-extrabold">see pricing</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="page-wrap pt-[30px] pb-[90px]">
        <h2 className="mb-[26px] font-display text-[clamp(44px,5.5vw,80px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
          or go <span className="font-serif font-normal tracking-[-0.01em] italic">topic by topic</span>
        </h2>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
          {PYQ_TOPICS.map(([subject, name], i) => (
            <Link
              key={name}
              href={practiceHref(name, subject === "Static GK" ? "static" : undefined)}
              className="flex min-h-40 flex-col gap-2 rounded-[26px] border-[3px] border-ink p-5 shadow-[4px_4px_0_#0B0B0F] transition-transform duration-200 hover:-translate-y-[3px] hover:-rotate-[1.5deg] motion-reduce:hover:transform-none"
              style={{ background: TOPIC_COLORS[i % TOPIC_COLORS.length] }}
            >
              <span className="text-xs font-extrabold tracking-[0.1em]">{subject.toUpperCase()}</span>
              <span className="mt-auto font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em]">{name}</span>
              <span className="text-sm font-bold">[N] past questions</span>
            </Link>
          ))}
        </div>
      </section>

      <SiteFooter extra="Papers reproduced for practice" />
    </div>
  );
}
