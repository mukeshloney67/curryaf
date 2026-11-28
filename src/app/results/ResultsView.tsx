"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteFooter } from "@/components/site";
import { ArrowCircle, Burst, Chinu, Grain, Logo } from "@/components/ui";
import { REVIEW } from "@/data/sample";

const TABS = [["all", "All 15"], ["bad", "Wrong 2"], ["skip", "Skipped 1"], ["ok", "Correct 12"]] as const;
const BADGE = { ok: ["correct", "#D4FF3F"], bad: ["wrong", "#FF8AD1"], skip: ["skipped", "#FFFFFF"] } as const;

const STATS = [
  { label: "SRINAGAR LEAGUE", value: <><span className="text-[26px] line-through opacity-75">#4</span> #3</>, sub: "You climbed a spot", cls: "bg-electric text-white -rotate-[1.5deg]" },
  { label: "STREAK", value: "8 days", sub: "Personal best", cls: "bg-orange text-ink rotate-1" },
  { label: "ACCURACY", value: "80%", sub: "2 wrong · 1 skipped", cls: "bg-lilac text-ink -rotate-[0.5deg]" },
  { label: "TIME", value: "8:14", sub: "33 sec per question", cls: "bg-white text-ink rotate-[1.5deg]" },
];

const LEAGUE = [
  { rank: 1, name: "[Student]", xp: "[XP]" },
  { rank: 2, name: "[Student]", xp: "[XP]" },
  { rank: 3, name: "Zoya (you)", xp: "+150 today", me: true },
  { rank: 4, name: "[Student]", xp: "[XP]" },
  { rank: 5, name: "[Student]", xp: "[XP]" },
];

export default function ResultsView() {
  const [filter, setFilter] = useState<(typeof TABS)[number][0]>("all");
  const rows = REVIEW.map((r, i) => ({ ...r, num: String(i + 1).padStart(2, "0") })).filter((r) => filter === "all" || r.status === filter);

  return (
    <div className="overflow-x-hidden bg-ink text-white">
      <section className="relative overflow-hidden">
        <Grain id="grain-results" opacity={0.08} light />
        <div className="page-wrap relative pt-6 pb-20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Logo size={24} />
            <span className="text-[13px] font-extrabold tracking-[0.16em] text-zinc-300">DAILY DROP · 27 NOV · RECAP</span>
            <Link href="/dashboard" className="flex min-h-11 items-center rounded-full border-2 border-white px-[18px] text-sm font-bold">back to home</Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-12">
            <div className="relative min-w-0 flex-[1_1_560px]">
              <span className="text-[13px] font-extrabold tracking-[0.16em] text-zinc-400">YOU SCORED</span>
              <div className="mt-1.5 flex flex-wrap items-end">
                <span className="-ml-[0.05em] font-display text-[clamp(220px,27vw,400px)] leading-[0.78] font-extrabold tracking-[-0.09em] text-lime">12</span>
                <span className="ml-2.5 font-serif text-[clamp(70px,8vw,120px)] leading-none italic">/15</span>
              </div>
              <div className="mt-[18px] flex flex-wrap items-center gap-3.5">
                <h1 className="font-serif text-[clamp(64px,7vw,104px)] leading-[0.9] font-normal italic">you ate.</h1>
                <span className="-rotate-[4deg] rounded-full bg-lime px-3.5 py-1.5 text-base font-extrabold text-ink">no crumbs</span>
              </div>
              <p className="mt-4 max-w-[520px] text-lg leading-normal text-zinc-300">One better than yesterday, and your best J&amp;K GK score this week.</p>
              <Burst size={150} fill="#FF8AD1" stroke="#FFFFFF" strokeWidth={2.5} spikes={16} inner={39} tilt={12} className="absolute! top-2.5 right-0">
                <span className="font-display text-[40px] leading-none font-extrabold tracking-[-0.04em]">+150</span>
                <span className="text-[13px] font-extrabold tracking-[0.12em]">XP</span>
              </Burst>
            </div>

            <div className="flex min-w-0 flex-[0_1_380px] flex-col items-center gap-[22px]">
              <div className="anim-float relative flex h-[444px] w-[250px] flex-col justify-between overflow-hidden rounded-[32px] border-4 border-white bg-lime p-[22px] text-ink shadow-[8px_8px_0_#FF8AD1]" role="img" aria-label="Story preview: 12 out of 15 on day 8">
                <span className="text-[11px] font-extrabold tracking-[0.14em]">CURRYAF · DAY 08</span>
                <span className="flex flex-col">
                  <span className="font-display text-[120px] leading-[0.8] font-extrabold tracking-[-0.08em]">12</span>
                  <span className="font-serif text-[44px] leading-none italic">/15 today</span>
                </span>
                <span className="flex flex-col gap-1.5">
                  <span className="font-serif text-[34px] leading-none italic">beat me?</span>
                  <span className="self-start rounded-full bg-ink px-3 py-1.5 text-xs font-extrabold text-lime">curryaf · [your link]</span>
                </span>
                <Chinu width={70} mood="big" decorative className="absolute top-[120px] right-3.5 rotate-[10deg]" />
              </div>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button type="button" className="h-[52px] cursor-pointer rounded-full border-[3px] border-white bg-pink px-5 text-base font-extrabold text-ink">Instagram story</button>
                <button type="button" className="h-[52px] cursor-pointer rounded-full border-[3px] border-white bg-lime px-5 text-base font-extrabold text-ink">WhatsApp</button>
                <button type="button" aria-label="Download image" className="flex size-[52px] cursor-pointer items-center justify-center rounded-full border-[3px] border-white text-white">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-[60px] grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
            {STATS.map((s) => (
              <div key={s.label} className={`flex flex-col gap-1 rounded-[28px] border-[3px] border-white p-5 ${s.cls}`}>
                <span className="text-xs font-extrabold tracking-[0.12em]">{s.label}</span>
                <span className="font-display text-[52px] leading-none font-extrabold tracking-[-0.05em]">{s.value}</span>
                <span className="text-sm font-bold">{s.sub}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-cream text-ink">
        <div className="page-wrap py-20">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
            <h2 className="font-display text-[clamp(44px,6vw,84px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
              <span className="font-serif font-normal tracking-[-0.01em] italic">review</span> your answers
            </h2>
            <div className="flex flex-wrap gap-1.5 rounded-full border-[2.5px] border-ink bg-white p-[5px]" role="group" aria-label="Filter answers">
              {TABS.map(([id, label]) => (
                <button key={id} type="button" onClick={() => setFilter(id)} aria-pressed={filter === id} className={`min-h-[42px] cursor-pointer rounded-full px-4 text-sm font-extrabold ${filter === id ? "bg-ink text-lime" : "text-ink"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {rows.map((r) => {
              const miss = r.status !== "ok";
              const [badge, badgeBg] = BADGE[r.status];
              return (
                <article key={r.num} className={`flex flex-wrap items-start gap-[18px] rounded-[26px] border-[3px] border-ink bg-white px-[22px] py-5 ${miss ? "shadow-hard" : ""}`}>
                  <span className="outline-num w-14 shrink-0 font-display text-[40px] leading-[0.9] font-extrabold tracking-[-0.06em]">{r.num}</span>
                  <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-2">
                    <span className="text-xs font-extrabold tracking-[0.1em] text-zinc-600">{r.tag}</span>
                    <h3 className="font-display text-[21px] leading-[1.15] font-extrabold tracking-[-0.02em]">{r.q}</h3>
                    <div className="flex flex-wrap gap-2 text-sm font-bold">
                      <span className={`rounded-full border-2 border-ink px-3 py-1 ${r.status === "bad" ? "bg-pink line-through" : r.status === "skip" ? "bg-cream" : "bg-lime"}`}>you: {r.yours}</span>
                      {miss && <span className="rounded-full border-2 border-ink bg-lime px-3 py-1">answer: {r.answer}</span>}
                    </div>
                    {miss && (
                      <p className="mt-0.5 text-[15px] leading-normal"><span className="font-serif text-xl italic">why: </span>{r.why}</p>
                    )}
                  </div>
                  <span className="self-center rounded-full border-[2.5px] border-ink px-3.5 py-1.5 font-display text-lg font-extrabold" style={{ background: badgeBg, transform: `rotate(${r.status === "ok" ? -2 : 3}deg)` }}>{badge}</span>
                </article>
              );
            })}
          </div>
          <button type="button" className="mt-5 h-[52px] cursor-pointer rounded-full border-[2.5px] border-ink px-6 text-base font-extrabold text-ink">show all 15</button>
        </div>
      </section>

      <section className="bg-cream pb-[90px] text-ink">
        <div className="page-wrap flex flex-wrap gap-5">
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-3 rounded-[34px] border-[3px] border-ink bg-pink p-[30px] shadow-hard-lg">
            <span className="text-xs font-extrabold tracking-[0.14em]">FOCUS NEXT</span>
            <h2 className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-display text-[52px] leading-none font-extrabold tracking-[-0.05em]">J&amp;K polity</span>
              <span className="font-serif text-[44px] leading-none font-normal italic">&amp; places</span>
            </h2>
            <p className="text-base leading-normal font-medium">Both misses today were dates and districts. A 10-question set on these will fix it.</p>
            <Link href="/jk-gk" className="mt-2 flex h-14 items-center gap-3 self-start rounded-full bg-ink pr-[7px] pl-[22px] font-display text-[19px] font-extrabold text-lime">
              practise these <ArrowCircle size={42} bg="#D4FF3F" color="#0B0B0F" />
            </Link>
          </div>
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-2.5 rounded-[34px] border-[3px] border-ink bg-electric p-[30px] text-white shadow-hard-lg">
            <h2 className="mb-1.5 font-serif text-[40px] leading-none font-normal italic">Srinagar this week</h2>
            {LEAGUE.map((l) => (
              <div key={l.rank} className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${l.me ? "-rotate-[1.5deg] border-[2.5px] border-ink bg-lime text-ink" : "bg-white/12"}`}>
                <span className="w-[34px] font-display text-2xl font-extrabold">{l.rank}</span>
                <span className="flex-1 font-bold">{l.name}</span>
                <span className="text-sm font-bold">{l.xp}</span>
              </div>
            ))}
            <span className="text-xs text-mist">Sample standings shown for design.</span>
          </div>
        </div>
      </section>

      <section className="bg-ink">
        <div className="page-wrap flex flex-col items-center gap-3 py-[90px] text-center">
          <span className="font-serif text-[clamp(36px,4vw,56px)] leading-none italic">the next drop lands tomorrow morning.</span>
          <span className="font-display text-[clamp(90px,13vw,200px)] leading-[0.85] font-extrabold tracking-[-0.07em] text-lime">keep the streak.</span>
          <button type="button" className="mt-5 h-16 cursor-pointer rounded-full bg-white px-7 font-display text-xl font-extrabold text-ink shadow-[5px_5px_0_#FF8AD1]">remind me at 7 AM</button>
        </div>
      </section>

      <SiteFooter bordered />
    </div>
  );
}
