"use client";

import { useState } from "react";
import { ACCENTS } from "@/design/accents";
import { Icon, type IconName } from "@/design/icons";
import { DemoTag } from "@/design/ui";
import { DEMO, DEMO_BADGES, DEMO_LEAGUE } from "@/content/demo";
import { AuraLevel, LeagueMini, Medal, StreakFlame, WeekDots } from "../progress/widgets";

const DAILY: { icon: IconName; title: string; sub: string; aura: number }[] = [
  { icon: "book", title: "Word of the day", sub: "fortnight · British & Australian", aura: 5 },
  { icon: "quote", title: "Slang of the day", sub: "“Keen?” · Australian", aura: 5 },
  { icon: "headphones", title: "Listening challenge", sub: "Gate change at JFK · American", aura: 15 },
  { icon: "mic", title: "Speaking challenge", sub: "Describe your weekend in 45 seconds", aura: 20 },
];

export function Habit() {
  const [done, setDone] = useState<boolean[]>([true, true, false, false]);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <section className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-7 lg:col-span-7 lg:row-span-2">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[17px] font-semibold">Today&apos;s set</h3>
          <span className="text-sm text-mute">{done.filter(Boolean).length} of 4 done</span>
        </div>
        <ul className="mt-4 flex flex-col gap-2">
          {DAILY.map((d, i) => (
            <li key={d.title}>
              <button
                type="button"
                onClick={() => setDone((x) => x.map((v, j) => (j === i ? !v : v)))}
                aria-pressed={done[i]}
                className={`flex min-h-16 w-full items-center gap-4 rounded-[22px] px-3 text-left transition-colors ${done[i] ? "bg-good-tint" : "bg-paper hover:bg-mist"}`}
              >
                <span className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors ${done[i] ? "bg-good text-white" : "bg-white text-night ring-1 ring-night/10"}`}>
                  <Icon name={done[i] ? "check" : d.icon} size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[15px] font-semibold ${done[i] ? "text-good" : ""}`}>{d.title}</span>
                  <span className="block truncate text-sm text-mute">{d.sub}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-aura-tint px-2.5 py-1 text-xs font-bold text-aura-deep tabular">
                  <Icon name="aura" size={13} /> {d.aura}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-mute">Tap to tick them off. Each one takes a couple of minutes.</p>
      </section>

      <section className="flex flex-col gap-5 rounded-[32px] bg-flame-tint p-6 sm:p-7 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-semibold">Streak</h3>
          <DemoTag />
        </div>
        <div className="flex items-center gap-5">
          <StreakFlame n={DEMO.streak} size={78} />
          <p className="max-w-[24ch] text-[15px] leading-snug">
            <span className="font-semibold">{DEMO.streak} days.</span> Practise a little every day and watch it grow.
          </p>
        </div>
        <WeekDots week={DEMO.week} today={DEMO.today} />
      </section>

      <section className="flex flex-col gap-4 rounded-[32px] bg-aura-tint p-6 sm:p-7 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-semibold">Aura</h3>
          <DemoTag />
        </div>
        <AuraLevel aura={DEMO.aura} />
        <p className="text-sm text-aura-deep">Earn Aura for every lesson, challenge and conversation, and level up as you go.</p>
      </section>

      <section className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-7 lg:col-span-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[17px] font-semibold">Weekly league</h3>
          <DemoTag />
        </div>
        <LeagueMini rows={DEMO_LEAGUE} />
        <p className="mt-3 text-sm text-mute">Friendly, weekly and opt-out any time. Everyone starts fresh on Monday.</p>
      </section>

      <section className="rounded-[32px] bg-night p-6 text-white sm:p-7 lg:col-span-6">
        <h3 className="text-[17px] font-semibold">Badges for real milestones</h3>
        <p className="mt-1 text-sm text-white/65">Not for opening the app. For your first perfect score, your first {ACCENTS.au.name} unit, your 500th word.</p>
        <ul className="mt-5 grid grid-cols-4 gap-3">
          {[DEMO_BADGES[3], DEMO_BADGES[8], DEMO_BADGES[5], DEMO_BADGES[9]].map((b) => (
            <li key={b.id} className="flex flex-col items-center gap-2 text-center">
              <Medal badge={b} size={64} />
              <span className="text-xs font-semibold leading-tight">{b.name}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
