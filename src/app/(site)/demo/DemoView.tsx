"use client";

import { useState } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { Scene } from "@/design/scenes";
import { Icon, type IconName } from "@/design/icons";
import { AccentSwitch } from "@/features/landing/AccentSwitch";
import { MiniLesson } from "@/features/lesson/MiniLesson";
import { KineticText } from "@/design/kinetic";

const MORE: [IconName, string][] = [
  ["headphones", "Longer listening clips with speed control"],
  ["wave", "Pronunciation drills for the sounds you find hard"],
  ["chat", "A role-play conversation to finish the unit"],
  ["bookmark", "Save any word or phrase to review later"],
];

export function DemoView({ initial }: { initial: AccentId }) {
  const [accent, setAccent] = useState<AccentId>(initial);
  return (
    <div data-accent={accent} className="relative overflow-hidden bg-accent-tint transition-colors duration-700">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 hidden w-[640px] opacity-25 mix-blend-multiply xl:block">
        <Scene id={accent} />
      </div>
      <div className="shell-wide relative grid grid-cols-1 items-start gap-10 py-12 sm:py-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28">
          <KineticText as="h1" trigger="mount" text="A two-minute lesson" className="display text-[clamp(44px,6vw,84px)]" />
          <p className="mt-5 max-w-[42ch] text-[18px] leading-relaxed text-night/75">
            Listen, fill the gap, then say it out loud in {ACCENTS[accent].long}. No account needed. Switch accents any time; the lesson starts again.
          </p>
          <div className="mt-7">
            <AccentSwitch value={accent} onChange={setAccent} label="Lesson accent" id="demo-switch" size="md" />
          </div>
          <div className="mt-10 rounded-[24px] bg-white/70 p-5">
            <p className="text-[15px] font-semibold">A full lesson also has</p>
            <ul className="mt-3 flex flex-col gap-2.5">
              {MORE.map(([i, t]) => (
                <li key={t} className="flex items-center gap-3 text-[15px] text-night/80">
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
                    <Icon name={i} size={16} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-5 text-[13px] text-mute">Audio plays with your device&apos;s voices. Speaking uses your microphone and your browser&apos;s speech recognition; nothing is saved without an account.</p>
        </div>
        <MiniLesson accent={accent} onAccentChange={setAccent} size="lg" />
      </div>
    </div>
  );
}
