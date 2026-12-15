"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { LiveWave, useRecorder } from "@/design/audio";
import { Icon } from "@/design/icons";
import { Button, ProgressBar, Segmented, Tag } from "@/design/ui";
import { DAILY, EXPRESSIONS } from "@/mock/content";
import { useAppAccent } from "../app/accent";
import { PracticeHeader } from "./common";
import { SpeakPanel } from "./SpeakPanel";

const FREE: Record<AccentId, { said: string; swaps: [string, string, string][] }> = {
  uk: { said: "My perfect weekend is a slow breakfast, a walk by the river and then I am meeting my friends for a drink in the evening.", swaps: [["I am meeting", "I'm meeting", "Contractions sound more natural in speech."], ["a drink", "a pint / a drink at the pub", "Very British weekend energy."]] },
  us: { said: "My perfect weekend is sleeping in, getting brunch with my friends and then going to a baseball game in the afternoon.", swaps: [["going to a baseball game", "catching a ballgame", "Casual and very American."], ["in the afternoon", "that afternoon", "Small tweak that flows better."]] },
  au: { said: "My perfect weekend is going to the beach in the afternoon and having a barbecue with my friends at night.", swaps: [["in the afternoon", "in the arvo", "The Aussie shortcut."], ["a barbecue", "a barbie", "Every Australian will smile."]] },
};

function FreeTalk({ accent }: { accent: AccentId }) {
  const rec = useRecorder({ maxMs: 6000, thinkMs: 1600 });
  const [left, setLeft] = useState(DAILY.speaking.seconds);
  useEffect(() => {
    if (rec.state !== "listening") return;
    setLeft(DAILY.speaking.seconds);
    const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000 / 7.5);
    return () => clearInterval(t);
  }, [rec.state]);
  const F = FREE[accent];
  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-[28px] bg-accent-tint p-6">
        <p className="text-sm font-semibold text-accent-deep">Speaking challenge · {DAILY.speaking.seconds} seconds</p>
        <p className="display-tight mt-2 text-[clamp(26px,3vw,36px)]">{DAILY.speaking.prompt}</p>
        <p className="mt-2 text-[15px] text-night/70">Try to use one expression from {ACCENTS[accent].long}.</p>
      </div>
      <div className="flex flex-col items-center gap-4 rounded-[28px] bg-white p-6 ring-1 ring-night/[0.06]">
        {rec.state === "listening" ? (
          <>
            <p className="display-tight text-[44px] tabular" aria-live="off">
              0:{String(left).padStart(2, "0")}
            </p>
            <LiveWave levels={rec.levels} height={72} />
          </>
        ) : rec.state === "thinking" ? (
          <p className="py-8 text-mute">Listening back…</p>
        ) : rec.state === "done" ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex w-full flex-col gap-5">
            <div>
              <p className="text-sm font-semibold text-mute">What we heard</p>
              <p className="mt-1 text-[18px] leading-relaxed">
                {F.said.split(new RegExp(`(${F.swaps.map((s) => s[0]).join("|")})`)).map((part, i) =>
                  F.swaps.some((s) => s[0] === part) ? (
                    <mark key={i} className="rounded bg-au-tint px-1 text-au-deep">
                      {part}
                    </mark>
                  ) : (
                    <span key={i}>{part}</span>
                  ),
                )}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  ["Clarity", 0.84],
                  ["Pace", 0.72],
                  ["Natural phrasing", 0.68],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-paper p-3">
                  <p className="flex justify-between text-sm font-semibold">
                    {k} <span className="tabular">{Math.round(v * 100)}</span>
                  </p>
                  <ProgressBar value={v} height={6} className="mt-2" color={v > 0.8 ? "bg-good" : "bg-warn"} label={k} />
                </div>
              ))}
            </div>
            <div>
              <p className="text-sm font-semibold text-mute">Sound more local</p>
              <ul className="mt-2 flex flex-col gap-2">
                {F.swaps.map(([a, b, why]) => (
                  <li key={a} className="flex flex-wrap items-center gap-2 rounded-2xl bg-paper p-3 text-[15px]">
                    <span className="text-mute line-through">{a}</span>
                    <Icon name="arrowRight" size={16} className="text-mute" />
                    <span className="voice text-[20px] text-accent-deep">{b}</span>
                    <span className="w-full text-sm text-mute">{why}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        ) : (
          <p className="py-6 text-mute">Tap record and talk. You have {DAILY.speaking.seconds} seconds.</p>
        )}
        <Button size="lg" variant={rec.state === "listening" ? "danger" : "accent"} icon={rec.state === "listening" ? "stop" : rec.state === "done" ? "replay" : "mic"} onClick={rec.state === "done" ? rec.reset : rec.toggle} disabled={rec.state === "thinking"}>
          {rec.state === "listening" ? "Stop" : rec.state === "done" ? "Try again" : "Record"}
        </Button>
        <p className="text-xs text-faint">Simulated transcript and scores for the prototype.</p>
      </div>
    </div>
  );
}

export function Speaking() {
  const accent = useAppAccent();
  const list = EXPRESSIONS.filter((e) => e.accent === accent);
  const [mode, setMode] = useState<"phrases" | "free">("phrases");
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [accent]);
  const cur = list[Math.min(i, list.length - 1)];
  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <PracticeHeader title="Speaking" sub="Hear it, say it, see which words landed. Repeat as often as you like." icon="mic" />
      <div className="mt-6">
        <Segmented
          label="Speaking mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: "phrases", label: "Phrases" },
            { value: "free", label: "Free talk" },
          ]}
        />
      </div>
      {mode === "free" ? (
        <div className="mt-6 max-w-[760px]">
          <FreeTalk accent={accent} />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <ol className="no-scrollbar -mx-[clamp(16px,4vw,48px)] flex gap-2 overflow-x-auto px-[clamp(16px,4vw,48px)] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0" aria-label="Phrases">
            {list.map((e, k) => (
              <li key={e.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setI(k)}
                  aria-current={k === i ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-[20px] px-4 py-3 text-left transition ${k === i ? "bg-accent text-on-accent" : "bg-white ring-1 ring-night/[0.06] hover:ring-night/20"}`}
                >
                  <span className={`text-sm font-bold tabular ${k === i ? "" : "text-faint"}`}>{k + 1}</span>
                  <span className="whitespace-nowrap text-[15px] font-semibold lg:whitespace-normal">{e.text}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-10">
            <AnimatePresence mode="wait">
              <motion.div key={cur.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
                <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
                  <Tag tone="soft">{cur.formality[0].toUpperCase() + cur.formality.slice(1)}</Tag>
                  <Tag tone="mist">Means: {cur.meaning}</Tag>
                </div>
                <SpeakPanel key={cur.id + accent} text={cur.text} accent={accent} size="lg" />
              </motion.div>
            </AnimatePresence>
            <div className="mt-8 flex justify-between border-t border-line pt-5">
              <Button variant="ghost" icon="arrowLeft" disabled={i === 0} onClick={() => setI((n) => n - 1)}>
                Previous
              </Button>
              <Button variant="soft" iconRight="arrowRight" disabled={i >= list.length - 1} onClick={() => setI((n) => n + 1)}>
                Next phrase
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
