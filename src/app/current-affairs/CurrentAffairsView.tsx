"use client";

import Link from "next/link";
import { useState } from "react";
import { Breadcrumb, SiteFooter, SiteNav } from "@/components/site";
import { ArrowCircle, ArrowUpRight, Chinu, Grain } from "@/components/ui";
import { CA_CATEGORY_COLORS, CA_DAYS, CA_ONE_LINERS, CA_STORIES, LEAGUE_TOP3 } from "@/data/sample";

const CATEGORIES = ["All", "J&K", "National", "International", "Economy", "Sports", "Schemes"];
const TODAY = 27; // The only day with sample stories so far.
const WEEKDAYS: Record<string, string> = { SAT: "saturday", SUN: "sunday", MON: "monday", TUE: "tuesday", WED: "wednesday", THU: "thursday", FRI: "friday" };

export default function CurrentAffairsView() {
  const [day, setDay] = useState(TODAY);
  const [cat, setCat] = useState("All");
  const weekday = WEEKDAYS[CA_DAYS.find((d) => d.num === day)!.dow];
  const isToday = day === TODAY;
  const stories = !isToday ? [] : cat === "All" ? CA_STORIES : CA_STORIES.filter((s) => s.cat === cat);

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav active="Current Affairs" />

      <header className="relative overflow-hidden border-b-[3px] border-ink bg-orange">
        <Grain id="grain-ca" />
        <div className="page-wrap relative flex flex-wrap items-end justify-between gap-8 pt-9 pb-10">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-1.5">
            <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Current Affairs" }, { label: `${day} Nov 2026` }]} />
            <h1 className="mt-2 flex flex-wrap items-baseline gap-x-[18px]">
              <span className="font-display text-[clamp(140px,17vw,250px)] leading-[0.78] font-extrabold tracking-[-0.08em]">{day}</span>
              <span className="flex flex-col">
                <span className="font-serif text-[clamp(56px,6.5vw,96px)] leading-[0.9] font-normal italic">november</span>
                <span className="font-display text-[22px] font-extrabold tracking-[-0.01em]">current affairs · {weekday}</span>
              </span>
            </h1>
            <div className="mt-[22px] flex flex-wrap gap-2" role="group" aria-label="Pick a day">
              {CA_DAYS.map((d) => {
                const on = day === d.num;
                return (
                  <button
                    key={d.num}
                    type="button"
                    onClick={() => setDay(d.num)}
                    aria-pressed={on}
                    className={`flex w-16 cursor-pointer flex-col items-center gap-0.5 rounded-[18px] border-[3px] border-ink py-2 ${on ? "-rotate-3 bg-ink text-lime" : "bg-white text-ink shadow-hard-sm"}`}
                  >
                    <span className="text-[11px] font-extrabold tracking-[0.1em]">{d.dow}</span>
                    <span className="font-display text-[26px] leading-none font-extrabold">{d.num}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <Link href="/quiz" className="relative flex min-w-0 flex-[0_1_380px] -rotate-[1.5deg] flex-col gap-2.5 rounded-[30px] border-[3px] border-ink bg-ink px-6 pt-6 pb-[22px] text-white shadow-[6px_6px_0_#D4FF3F]">
            <Chinu width={78} fill="#D4FF3F" decorative className="anim-wiggle absolute -top-[42px] -right-[18px]" />
            <span className="text-xs font-extrabold tracking-[0.14em] text-lime">READ IT, THEN PROVE IT</span>
            <span className="font-display text-[46px] leading-none font-extrabold tracking-[-0.05em]">today's quiz</span>
            <span className="text-[15px] text-zinc-300">15 questions from this page · 10 min · +150 XP</span>
            <span className="mt-1.5 flex h-[50px] items-center gap-2.5 self-start rounded-full bg-lime pr-1.5 pl-[18px] font-display text-lg font-extrabold text-ink">
              start <ArrowCircle size={38} />
            </span>
          </Link>
        </div>
      </header>

      <div className="page-wrap flex flex-wrap items-start gap-9 pt-10 pb-20">
        <main className="flex min-w-0 flex-[999_1_600px] flex-col gap-[22px]">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {CATEGORIES.map((label) => {
              const on = cat === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setCat(label)}
                  aria-pressed={on}
                  className="min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-[15px] font-extrabold"
                  style={on ? { background: "#0B0B0F", color: "#FFFFFF" } : { background: CA_CATEGORY_COLORS[label] ?? "#FFFFFF" }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {stories.length === 0 && (
            <div className="anim-in flex flex-col items-start gap-3 rounded-[28px] border-[3px] border-dashed border-ink bg-white px-6 py-[26px]" aria-live="polite">
              <p className="font-serif text-[30px] leading-tight italic">
                {isToday ? `no ${cat} stories today.` : `stories for ${day} november aren't loaded yet.`}
              </p>
              <button type="button" onClick={() => { setDay(TODAY); setCat("All"); }} className="min-h-11 cursor-pointer rounded-full bg-ink px-[18px] text-[15px] font-extrabold text-lime">
                {isToday ? "show all stories" : "back to today"}
              </button>
            </div>
          )}

          {stories.map((s, i) => (
            <article key={s.headline} className="flex items-start gap-5 rounded-[28px] border-[3px] border-ink bg-white px-6 py-[22px] shadow-hard">
              <span className="outline-num shrink-0 font-display text-[64px] leading-[0.85] font-extrabold tracking-[-0.06em]">{String(i + 1).padStart(2, "0")}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <span className="self-start rounded-full border-2 border-ink px-2.5 py-[3px] text-xs font-extrabold tracking-[0.1em]" style={{ background: CA_CATEGORY_COLORS[s.cat] }}>{s.cat}</span>
                <h2 className="font-display text-[26px] leading-[1.08] font-extrabold tracking-[-0.03em]">{s.headline}</h2>
                <p className="text-base leading-[1.55] text-zinc-700">{s.summary}</p>
                <div className="flex flex-wrap items-center gap-2.5 rounded-2xl bg-cream px-3.5 py-2.5">
                  <span className="font-serif text-xl leading-none italic">exam angle</span>
                  <span className="min-w-[200px] flex-1 text-sm font-semibold">{s.angle}</span>
                </div>
              </div>
            </article>
          ))}

          <Link href="/quiz" className="flex items-center justify-between gap-4 rounded-[28px] border-[3px] border-ink bg-lime px-[26px] py-[22px] shadow-hard">
            <span className="flex flex-col">
              <span className="font-serif text-[30px] leading-none italic">read all 15?</span>
              <span className="font-display text-[34px] leading-[1.05] font-extrabold tracking-[-0.04em]">now prove it in 10 minutes.</span>
            </span>
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-ink text-lime"><ArrowUpRight size={28} /></span>
          </Link>
        </main>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-[22px]">
          <div className="flex flex-col gap-3 rounded-[28px] border-[3px] border-ink bg-pink p-[22px]">
            <h2 className="font-serif text-4xl leading-none font-normal italic">one-liners</h2>
            <p className="text-sm font-semibold">{isToday ? "Today's facts in a single line each, for last-minute revision." : `One-liners for ${day} November aren't loaded yet.`}</p>
            <ol className="flex flex-col gap-2">
              {(isToday ? CA_ONE_LINERS : []).map((o) => (
                <li key={o} className="rounded-[14px] border-2 border-ink bg-white px-3 py-[9px] text-sm leading-[1.4] font-semibold">{o}</li>
              ))}
            </ol>
          </div>

          <div className="relative flex flex-col gap-2.5 rounded-[28px] bg-ink p-[22px] text-white">
            <span className="absolute -top-3.5 right-[18px] rotate-6 rounded-full border-[3px] border-ink bg-lime px-3 py-[3px] font-display text-[15px] font-extrabold text-ink">PRO</span>
            <h2 className="flex items-baseline gap-2">
              <span className="font-display text-[34px] font-extrabold tracking-[-0.04em]">November</span>
              <span className="font-serif text-[32px] font-normal text-lime italic">PDF</span>
            </h2>
            <p className="text-sm leading-normal text-zinc-300">The whole month's current affairs and one-liners in one printable file.</p>
            <Link href="/pricing" className="mt-1 flex min-h-11 items-center self-start rounded-full border-2 border-white px-[18px] text-sm font-bold">Get Pro · [YOUR PRICE]</Link>
          </div>

          <div className="flex flex-col gap-3 rounded-[28px] border-[3px] border-ink bg-electric p-[22px] text-white">
            <h2 className="font-serif text-[32px] leading-none font-normal italic">district league</h2>
            {LEAGUE_TOP3.map((l) => (
              <div key={l.rank} className="flex items-center gap-3 rounded-[14px] bg-white/12 px-3 py-2">
                <span className="w-[26px] font-display text-2xl font-extrabold">{l.rank}</span>
                <span className="flex-1 font-bold">{l.name}</span>
                <span className="text-[13px] font-semibold text-mist">{l.xp}</span>
              </div>
            ))}
            <span className="text-xs text-mist">Sample standings shown for design.</span>
          </div>
        </aside>
      </div>

      <SiteFooter />
    </div>
  );
}
