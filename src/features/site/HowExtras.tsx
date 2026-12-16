"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { Waveform } from "@/design/audio";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { ProgressRing, Segmented } from "@/design/ui";
import { KIND, STAGES, type LessonKind } from "@/content/curriculum";

const KIND_COPY: Record<LessonKind, string> = {
  words: "Flashcards with audio, an example and how the word changes across accents.",
  listen: "Short real-life clips at the speed you choose, with a transcript you can hide.",
  sounds: "Stress, vowels and tricky consonants, compared side by side.",
  speak: "Say a line out loud and see which words need another go.",
  slang: "What it means, how rude it is and when you can get away with it.",
  chat: "Role-play a café, an interview or a party, with hints when you're stuck.",
  grammar: "Quick patterns, including the ones that differ between accents.",
  check: "A short mixed review at the end of each unit that unlocks the next.",
};

export function LessonKinds() {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {(Object.keys(KIND) as LessonKind[]).map((k) => (
        <li key={k} className="rounded-[24px] bg-paper p-5">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-night text-white">
            <Icon name={KIND[k].icon} size={22} />
          </span>
          <h3 className="mt-4 text-lg font-semibold">{KIND[k].label}</h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-mute">{KIND_COPY[k]}</p>
        </li>
      ))}
    </ul>
  );
}

const STAGE_COPY = [
  "Greetings, thanks, sorry, numbers and introducing yourself.",
  "Cafés, weather, plans and the quick replies that keep a chat going.",
  "Directions, renting, study and work basics, with clearer pronunciation.",
  "Longer conversations, opinions, phone calls and fast listening.",
  "Humour, understatement, regional words and sounding relaxed.",
];

export function PathStages() {
  const [accent, setAccent] = useState<AccentId>("uk");
  return (
    <div data-accent={accent}>
      <Segmented
        label="Show the path for"
        value={accent}
        onChange={setAccent}
        options={ACCENT_ORDER.map((id) => ({ value: id, label: ACCENTS[id].name }))}
      />
      <ol className="relative mt-8 grid grid-cols-1 gap-4 md:grid-cols-5">
        <div aria-hidden="true" className="absolute top-7 right-[10%] left-[10%] hidden h-1.5 rounded-full bg-accent-soft transition-colors duration-500 md:block" />
        {STAGES.map((s, i) => (
          <li key={s.n} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
            <motion.span
              key={accent + s.n}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.06, type: "spring", stiffness: 380, damping: 22 }}
              className="relative z-[1] inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-on-accent ring-4 ring-paper"
            >
              {s.cefr}
            </motion.span>
            <div>
              <h3 className="text-lg font-semibold md:mt-3">{s.name}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-mute">{STAGE_COPY[i]}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function FeedbackExample() {
  const words: [string, "good" | "warn" | "bad", string?][] = [
    ["Could", "good"],
    ["I", "good"],
    ["get", "good"],
    ["a", "good"],
    ["flat", "warn", "Shorter 'a', like 'flat' in 'cat'."],
    ["white,", "good"],
    ["please?", "good"],
  ];
  const [pick, setPick] = useState(4);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" data-accent="uk">
      <div className="rounded-[28px] bg-white/[0.06] p-6 ring-1 ring-white/10 sm:p-8">
        <div className="flex items-center gap-3 text-sm text-white/70">
          <AccentBadge id="uk" size={32} /> British English · Speaking
        </div>
        <p className="voice-uk mt-6 text-[clamp(30px,4vw,48px)] leading-tight">
          {words.map(([w, t], i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPick(i)}
              aria-pressed={pick === i}
              className={`mr-[0.25em] rounded-lg px-1 transition-colors ${t === "good" ? "text-[#7fe0b5]" : "text-[#ffc46b] underline decoration-wavy decoration-2 underline-offset-[6px]"} ${pick === i ? "bg-white/10" : "hover:bg-white/5"}`}
            >
              {w}
            </button>
          ))}
        </p>
        <div className="mt-6 rounded-2xl bg-white/[0.06] p-3">
          <Waveform seed="Could I get a flat white, please?" bars={48} height={40} progress={1} played="#ffffff" rest="rgba(255,255,255,.22)" />
        </div>
        <p className="mt-4 text-sm text-white/60">Tap a word to see its note. Example feedback, not a real recording.</p>
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-5 rounded-[28px] bg-white p-6 text-night">
          <ProgressRing value={0.86} size={84} stroke={9} color="#0B8F5C">
            <span className="text-xl font-bold">86</span>
          </ProgressRing>
          <div>
            <p className="text-lg font-semibold">Nearly there</p>
            <p className="text-[15px] text-mute">6 of 7 words sounded natural.</p>
          </div>
        </div>
        <div className="rounded-[28px] bg-white p-6 text-night">
          <p className="text-sm font-semibold text-mute">“{words[pick][0].replace(/[,?]/g, "")}”</p>
          <p className="mt-2 text-[17px] leading-relaxed">{words[pick][2] ?? "Sounded natural. Nice."}</p>
        </div>
      </div>
    </div>
  );
}
