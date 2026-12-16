"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ACCENT_ORDER, ACCENTS } from "@/design/accents";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Button, ProgressBar } from "@/design/ui";
import { useContent } from "@/lib/session";
import { play as sfx } from "@/lib/sfx";
import { useAppAccent } from "../app/accent";
import { PracticeHeader, savePractice, useStopwatch } from "./common";

export function Grammar() {
  const accent = useAppAccent();
  const GRAMMAR = useContent().grammar;
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const results = useRef<{ item: string; correct: boolean }[]>([]);
  const clock = useStopwatch();
  const done = i >= GRAMMAR.length;
  const g = GRAMMAR[Math.min(i, GRAMMAR.length - 1)];
  useEffect(() => {
    if (!done || !results.current.length) return;
    savePractice({ skill: "grammar", accent, seconds: clock.seconds(), results: results.current });
    results.current = [];
  }, [done, accent, clock]);
  if (!g) return <p className="shell py-20 text-center text-mute">Grammar patterns are on their way.</p>;
  const next = () => {
    setPick(null);
    setI((n) => n + 1);
  };
  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <PracticeHeader title="Grammar" sub="Short patterns, with a heads-up wherever British, American and Australian English do it differently." icon="book" />
      <div className="mx-auto mt-8 max-w-[760px]">
        <div className="mb-5 flex items-center gap-3">
          <ProgressBar value={i / GRAMMAR.length} label="Grammar set progress" />
          <span className="shrink-0 text-sm font-semibold text-mute tabular">
            {Math.min(i + 1, GRAMMAR.length)}/{GRAMMAR.length}
          </span>
        </div>
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-4 rounded-[32px] bg-white p-10 text-center ring-1 ring-night/[0.06]">
              <Mascot accent={accent} mood="grin" size={120} bob />
              <p className="display-tight text-[36px]">
                {score} of {GRAMMAR.length}
              </p>
              <p className="text-mute">Patterns you missed are added to your revision.</p>
              <Button
                variant="accent"
                icon="replay"
                onClick={() => {
                  setI(0);
                  setScore(0);
                  clock.restart();
                }}
              >
                Go again
              </Button>
            </motion.div>
          ) : (
            <motion.div key={g.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="flex flex-col gap-5">
              <div className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-8">
                <p className="text-sm font-semibold text-accent-deep">{g.topic}</p>
                <p className="mt-3 text-[clamp(22px,2.6vw,30px)] leading-snug font-semibold">{g.prompt}</p>
                <div className="mt-6 flex flex-col gap-3" role="group" aria-label="Answers">
                  {g.options.map((o, k) => {
                    const st = pick === null ? "idle" : k === g.answer ? "right" : k === pick ? "wrong" : "idle";
                    return (
                      <button
                        key={o}
                        type="button"
                        disabled={pick !== null}
                        onClick={() => {
                          setPick(k);
                          results.current.push({ item: g.id, correct: k === g.answer });
                          sfx(k === g.answer ? "right" : "wrong");
                          if (k === g.answer) setScore((s) => s + 1);
                        }}
                        className={`flex min-h-14 items-center justify-between rounded-[18px] px-5 text-left text-[17px] font-medium ring-2 ring-inset transition ${st === "right" ? "bg-good-tint text-good ring-good" : st === "wrong" ? "bg-bad-tint text-bad ring-bad" : "ring-night/10 hover:ring-night/30 disabled:opacity-50"}`}
                      >
                        {o}
                        {st !== "idle" && <Icon name={st === "right" ? "check" : "x"} size={20} />}
                      </button>
                    );
                  })}
                </div>
              </div>
              {pick !== null && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 rounded-[28px] bg-night p-6 text-white">
                  <p className="text-[16px] leading-relaxed text-white/85">{g.why}</p>
                  {g.varies && (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {ACCENT_ORDER.map((a) => (
                        <li key={a} className={`flex items-center gap-2.5 rounded-2xl p-3 ${a === accent ? "bg-white text-night" : "bg-white/10"}`}>
                          <AccentBadge id={a} size={28} />
                          <span>
                            <span className="block text-xs font-semibold opacity-70">{ACCENTS[a].name}</span>
                            <span className="block text-[15px] font-semibold">{g.varies?.[a]}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Button variant="light" className="self-end ring-0" iconRight="arrowRight" onClick={next}>
                    {i === GRAMMAR.length - 1 ? "See score" : "Next"}
                  </Button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
