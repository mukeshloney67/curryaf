"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ACCENT_ORDER, ACCENTS } from "@/design/accents";
import { Waveform } from "@/design/audio";
import { EASE } from "@/design/kinetic";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { ProgressRing } from "@/design/ui";
import { Phone } from "./Phone";

/* Three little app screens, shown in the sticky phone as you scroll. */

function ScreenPick() {
  return (
    <div className="flex h-full flex-col gap-3 px-5 pt-4">
      <p className="text-xs font-semibold text-mute">Step 1 of 5</p>
      <p className="display-tight text-[26px]">Which English do you want to speak?</p>
      {ACCENT_ORDER.map((id) => (
        <div key={id} data-accent={id} className={`flex items-center gap-3 rounded-[20px] p-3 ${id === "au" ? "bg-accent text-on-accent ring-4 ring-accent-soft" : "bg-white ring-1 ring-night/10"}`}>
          <AccentBadge id={id} size={38} />
          <span className="voice text-[19px]" style={id === "us" ? { fontSize: 23 } : id === "au" ? { fontSize: 17 } : undefined}>
            {ACCENTS[id].long}
          </span>
          {id === "au" && <Icon name="check" size={20} className="ml-auto" />}
        </div>
      ))}
      <div className="rounded-[20px] border-2 border-dashed border-night/15 p-3 text-center text-sm font-medium text-mute">Explore all three</div>
      <div className="mt-auto mb-6 rounded-full bg-night py-3.5 text-center text-[15px] font-semibold text-white">Continue</div>
    </div>
  );
}

function ScreenDaily() {
  const items: [string, string, boolean][] = [
    ["headphones", "Listening: Beach this arvo?", true],
    ["quote", "Slang of the day: keen", true],
    ["mic", "Say it: ordering brekkie", false],
    ["cards", "5 quick words", false],
  ];
  return (
    <div className="flex h-full flex-col gap-3 px-5 pt-4" data-accent="au">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-mute">Thursday</p>
          <p className="display-tight text-[24px]">Today&apos;s 10</p>
        </div>
        <ProgressRing value={0.6} size={58} stroke={7} color="var(--color-au)">
          <span className="text-[13px] font-bold">6/10</span>
        </ProgressRing>
      </div>
      <div className="flex items-center gap-2 rounded-[18px] bg-flame-tint px-3 py-2.5 text-sm font-semibold text-[#a83f00]">
        <Icon name="flame" size={18} className="text-flame" /> 23-day streak. Keep it going.
      </div>
      {items.map(([icon, label, done]) => (
        <div key={label} className="flex items-center gap-3 rounded-[18px] bg-white p-3 ring-1 ring-night/[0.07]">
          <span className={`inline-flex size-10 items-center justify-center rounded-full ${done ? "bg-good text-white" : "bg-accent-tint text-accent-deep"}`}>
            <Icon name={done ? "check" : (icon as "mic")} size={18} />
          </span>
          <span className={`text-[14px] font-medium ${done ? "text-mute line-through decoration-night/30" : ""}`}>{label}</span>
        </div>
      ))}
    </div>
  );
}

function ScreenFeedback() {
  const words: [string, "good" | "warn"][] = [["I'm", "good"], ["absolutely", "good"], ["knackered.", "warn"]];
  return (
    <div className="flex h-full flex-col gap-3 px-5 pt-4" data-accent="uk">
      <p className="text-xs font-semibold text-mute">Speaking · British English</p>
      <p className="voice text-[30px] leading-tight">
        {words.map(([w, t]) => (
          <span key={w} className={t === "good" ? "text-good" : "text-warn underline decoration-wavy decoration-2 underline-offset-4"}>
            {w}{" "}
          </span>
        ))}
      </p>
      <div className="rounded-[20px] bg-white p-3 ring-1 ring-night/[0.07]">
        <Waveform seed="I'm absolutely knackered." bars={34} height={34} progress={1} />
      </div>
      <div className="flex items-center gap-3 rounded-[20px] bg-white p-3 ring-1 ring-night/[0.07]">
        <ProgressRing value={0.86} size={56} stroke={7} color="#0B8F5C">
          <span className="text-sm font-bold">86</span>
        </ProgressRing>
        <p className="text-[13px] leading-snug">
          <span className="font-semibold">Nearly there.</span> Drop the R: say <span className="font-semibold">NACK-uhd</span>, not NACK-erd.
        </p>
      </div>
      <div className="mt-auto mb-4 flex items-end justify-between">
        <Mascot accent="uk" mood="grin" size={86} />
        <div className="rounded-full bg-night px-5 py-3.5 text-[15px] font-semibold text-white">Try again</div>
      </div>
    </div>
  );
}

const STEPS: { title: string; body: string; screen: ReactNode }[] = [
  { title: "Pick your English", body: "Australian, British or American. Tell us your goal and level, and we build a path that fits. You can switch accents any time, or learn all three.", screen: <ScreenPick /> },
  { title: "Practise ten minutes a day", body: "A short daily set: one listening clip, one expression, a word or two and something to say out loud. Done before your coffee cools.", screen: <ScreenDaily /> },
  { title: "Hear yourself improve", body: "Record yourself and see which words landed and which need another go, with tips in plain English. Not a test, just practice.", screen: <ScreenFeedback /> },
];

export function HowSteps() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, []);
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
      <div className="hidden lg:block">
        <div className="sticky top-[14vh] flex justify-center">
          <Phone label={`App screen: ${STEPS[active].title}`}>
            <AnimatePresence mode="wait">
              <motion.div key={active} className="h-full" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16, scale: 0.98 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}>
                {STEPS[active].screen}
              </motion.div>
            </AnimatePresence>
          </Phone>
        </div>
      </div>
      <ol className="flex flex-col lg:py-[4vh]">
        {STEPS.map((s, i) => (
          <li
            key={s.title}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-i={i}
            className="flex flex-col gap-4 py-8 lg:min-h-[58vh] lg:justify-center lg:py-0"
          >
            <span className={`display text-[clamp(64px,8vw,120px)] transition-colors duration-500 ${active === i ? "text-night" : "text-night/15 lg:text-night/15"} max-lg:text-night`} aria-hidden="true">
              {i + 1}
            </span>
            <h3 className="display-tight flex items-baseline text-[clamp(28px,3.4vw,44px)]">
              {/* The portfolio's project-index arrow: it points at the step you're reading. */}
              <motion.span
                aria-hidden="true"
                className="inline-block shrink-0 overflow-hidden whitespace-nowrap"
                initial={false}
                animate={{ width: active === i ? "1.15em" : "0em", opacity: active === i ? 1 : 0 }}
                transition={{ duration: 0.5, ease: EASE.inOut }}
              >
                →
              </motion.span>
              <span>{s.title}</span>
            </h3>
            <p className="max-w-[44ch] text-[17px] leading-relaxed text-night/75">{s.body}</p>
            <div className="mt-4 lg:hidden">
              <Phone>{s.screen}</Phone>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
