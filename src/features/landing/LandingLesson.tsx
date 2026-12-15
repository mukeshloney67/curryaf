"use client";

import { ACCENTS } from "@/design/accents";
import { MiniLesson } from "../lesson/MiniLesson";
import { AccentSwitch } from "./AccentSwitch";
import { useLandingAccent } from "./Hero";

export function LandingLesson() {
  const { accent, setAccent } = useLandingAccent();
  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
      <div className="lg:sticky lg:top-28">
        <h2 id="lesson" className="display text-[clamp(38px,5.6vw,80px)]">
          Try a lesson. Right here.
        </h2>
        <p className="mt-5 max-w-[40ch] text-[17px] leading-relaxed text-night/75 sm:text-[19px]">Three quick steps in {ACCENTS[accent].long}: listen, fill the gap, then say it. No sign-up.</p>
        <div className="mt-7">
          <AccentSwitch value={accent} onChange={setAccent} label="Lesson accent" id="lesson-switch" size="md" />
        </div>
      </div>
      <MiniLesson accent={accent} onAccentChange={setAccent} />
    </div>
  );
}
