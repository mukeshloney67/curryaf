"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { fakeScores, LiveWave, PlayButton, scoreTone, usePlayback, useRecorder, Waveform } from "@/design/audio";
import { Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Confetti } from "@/design/overlay";
import { Button, ButtonLink, ProgressBar } from "@/design/ui";

type Script = {
  listen: { text: string; q: string; options: string[]; answer: number; why: string };
  gap: { before: string; after: string; options: string[]; answer: number; why: string };
  say: string;
  words: string[];
};

export const MINI: Record<AccentId, Script> = {
  uk: {
    listen: { text: "I'm absolutely knackered.", q: "What does she mean?", options: ["She's very tired", "She's angry", "She's hungry"], answer: 0, why: "'Knackered' is casual British for exhausted." },
    gap: { before: "Fancy a", after: "? I'm putting the kettle on.", options: ["cuppa", "cupboard", "coffee shop"], answer: 0, why: "A 'cuppa' is a cup of tea. 'Fancy a...?' means 'would you like...?'" },
    say: "Cheers, that's brilliant.",
    words: ["knackered", "cuppa", "fancy", "cheers"],
  },
  us: {
    listen: { text: "Can I take a rain check?", q: "What does he want?", options: ["To do it another time", "To check the weather", "To pay the bill"], answer: 0, why: "A 'rain check' is a polite way to postpone." },
    gap: { before: "Tacos tonight? Yeah, I'm", after: ".", options: ["down", "under", "low"], answer: 0, why: "'I'm down' means you're in." },
    say: "My bad, I'm running late.",
    words: ["rain check", "I'm down", "my bad"],
  },
  au: {
    listen: { text: "See ya this arvo.", q: "When are they meeting?", options: ["This afternoon", "This evening", "Tomorrow morning"], answer: 0, why: "'Arvo' is Aussie for afternoon." },
    gap: { before: "Beach tomorrow,", after: "?", options: ["keen", "eager", "hungry"], answer: 0, why: "'Keen?' is how Australians ask if you're up for something." },
    say: "No worries, too easy.",
    words: ["arvo", "keen", "too easy", "no worries"],
  },
};

const STEPS = ["Listen", "Fill the gap", "Say it", "Done"];

function Choice({ text, state, onClick, disabled }: { text: string; state: "idle" | "right" | "wrong"; onClick: () => void; disabled?: boolean }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      animate={state === "wrong" ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
      transition={{ duration: 0.4 }}
      className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-[18px] px-4 text-left text-[16px] font-medium ring-2 ring-inset transition-colors ${
        state === "right" ? "bg-good-tint text-good ring-good" : state === "wrong" ? "bg-bad-tint text-bad ring-bad" : "bg-white ring-night/10 hover:ring-night/30 disabled:hover:ring-night/10"
      }`}
    >
      {text}
      {state !== "idle" && <Icon name={state === "right" ? "check" : "x"} size={20} />}
    </motion.button>
  );
}

export function MiniLesson({ accent, onAccentChange, size = "md" }: { accent: AccentId; onAccentChange?: (a: AccentId) => void; size?: "md" | "lg" }) {
  const S = MINI[accent];
  const A = ACCENTS[accent];
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [pickA, setPickA] = useState<number | null>(null);
  const [pickB, setPickB] = useState<number | null>(null);
  const [fire, setFire] = useState(0);
  const [aura, setAura] = useState(0);
  const play = usePlayback(2200);
  const rec = useRecorder({ maxMs: 3200 });
  const scores = fakeScores(S.say, 1);

  // Changing accent restarts the lesson.
  useEffect(() => {
    setStep(0);
    setPickA(null);
    setPickB(null);
    rec.reset();
    play.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accent]);

  useEffect(() => {
    if (step !== 3) return;
    setFire((f) => f + 1);
    if (reduce) {
      setAura(30);
      return;
    }
    let n = 0;
    const t = setInterval(() => {
      n += 2;
      setAura(Math.min(30, n));
      if (n >= 30) clearInterval(t);
    }, 35);
    return () => clearInterval(t);
  }, [step, reduce]);

  const okA = pickA === S.listen.answer;
  const okB = pickB === S.gap.answer;
  const big = size === "lg";

  return (
    <div data-accent={accent} className={`relative overflow-hidden rounded-[36px] bg-white shadow-lift ring-1 ring-night/[0.06] ${big ? "p-5 sm:p-8" : "p-5 sm:p-7"}`}>
      <Confetti fire={fire} />
      {/* top bar */}
      <div className="flex items-center gap-4">
        <span className="voice shrink-0 text-lg" style={accent === "us" ? { fontSize: 22 } : accent === "au" ? { fontSize: 16 } : undefined}>
          {A.name}
        </span>
        <ProgressBar value={step / 3} label="Lesson progress" />
        <span className="shrink-0 text-sm font-semibold text-mute tabular">{Math.min(step + 1, 3)}/3</span>
      </div>
      <p className="mt-1 text-xs font-semibold text-mute">{STEPS[step]}</p>

      <div className={`relative ${big ? "min-h-[440px]" : "min-h-[400px]"}`}>
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="s0" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ type: "spring", stiffness: 320, damping: 32 }} className="flex flex-col gap-5 pt-5">
              <div className="flex items-center gap-4 rounded-[24px] bg-accent-tint p-4">
                <PlayButton label={`“${S.listen.text}”`} playing={play.playing} onClick={play.toggle} size={56} />
                <div className="min-w-0 flex-1">
                  <Waveform seed={S.listen.text} bars={32} height={40} progress={play.progress} playing={play.playing} onSeek={play.seek} />
                  <p className={`mt-2 text-[15px] font-medium transition-opacity ${pickA !== null ? "opacity-100" : "opacity-0"}`} aria-hidden={pickA === null}>
                    “{S.listen.text}”
                  </p>
                </div>
              </div>
              <p className="display-tight text-[24px]">{S.listen.q}</p>
              <div className="flex flex-col gap-2.5">
                {S.listen.options.map((o, i) => (
                  <Choice key={o} text={o} disabled={okA} state={pickA === i ? (i === S.listen.answer ? "right" : "wrong") : "idle"} onClick={() => setPickA(i)} />
                ))}
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ type: "spring", stiffness: 320, damping: 32 }} className="flex flex-col gap-6 pt-6">
              <p className="display-tight text-[24px]">Fill the gap</p>
              <LayoutGroup>
                <p className="voice text-[clamp(26px,3vw,36px)] leading-snug" style={accent === "us" ? { fontSize: "clamp(32px,3.6vw,44px)" } : accent === "au" ? { fontSize: "clamp(22px,2.5vw,30px)" } : undefined}>
                  {S.gap.before}{" "}
                  <span className="inline-flex min-w-[3.5em] justify-center border-b-4 border-accent align-baseline">
                    {pickB !== null ? (
                      <motion.span layoutId={`opt-${pickB}`} className={`rounded-xl px-2 ${okB ? "bg-good-tint text-good" : "bg-bad-tint text-bad"}`}>
                        {S.gap.options[pickB]}
                      </motion.span>
                    ) : (
                      <span className="opacity-0">____</span>
                    )}
                  </span>
                  {S.gap.after}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {S.gap.options.map((o, i) =>
                    pickB === i ? (
                      <span key={o} className="min-h-12 rounded-full bg-mist px-5" style={{ width: `${o.length * 0.6 + 2.6}em` }} aria-hidden="true" />
                    ) : (
                      <motion.button
                        key={o}
                        layoutId={`opt-${i}`}
                        type="button"
                        disabled={okB}
                        onClick={() => setPickB(i)}
                        className="min-h-12 rounded-full bg-white px-5 text-[16px] font-semibold ring-2 ring-inset ring-night/12 hover:ring-night/35 disabled:opacity-50"
                      >
                        {o}
                      </motion.button>
                    ),
                  )}
                </div>
              </LayoutGroup>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ type: "spring", stiffness: 320, damping: 32 }} className="flex flex-col items-center gap-6 pt-8 text-center">
              <p className="text-sm font-semibold text-mute">Say it out loud</p>
              <p className="voice text-[clamp(30px,3.4vw,42px)] leading-tight" style={accent === "us" ? { fontSize: "clamp(36px,4vw,50px)" } : accent === "au" ? { fontSize: "clamp(24px,2.8vw,34px)" } : undefined}>
                {S.say.split(" ").map((w, i) => {
                  const t = rec.state === "done" ? scoreTone(scores[i].score) : null;
                  return (
                    <span key={i} className={t === "good" ? "text-good" : t ? "text-warn underline decoration-wavy decoration-2 underline-offset-4" : ""}>
                      {w}{" "}
                    </span>
                  );
                })}
              </p>
              <div className="h-16 w-full max-w-[360px]">{rec.state === "listening" ? <LiveWave levels={rec.levels.slice(-28)} height={64} /> : rec.state === "thinking" ? <p className="pt-5 text-sm text-mute">Checking…</p> : rec.state === "done" ? <p className="pt-4 text-[15px] font-medium">Sounds natural. Nice one.</p> : null}</div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={rec.toggle}
                disabled={rec.state === "thinking"}
                aria-label={rec.state === "listening" ? "Stop recording" : "Start recording"}
                className={`relative inline-flex size-20 items-center justify-center rounded-full shadow-[0_5px_0_var(--accent-deep)] ${rec.state === "listening" ? "bg-bad text-white" : "bg-accent text-on-accent"}`}
              >
                {rec.state === "listening" && <span className="absolute inset-0 animate-ring rounded-full bg-bad" />}
                <Icon name={rec.state === "listening" ? "stop" : rec.state === "done" ? "replay" : "mic"} size={30} className="relative" />
              </motion.button>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }} className="flex flex-col items-center gap-4 pt-6 text-center">
              <motion.div initial={{ y: 40, rotate: -10 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 12, delay: 0.1 }}>
                <Mascot accent={accent} mood="grin" size={120} />
              </motion.div>
              <p className="display text-[clamp(34px,4vw,48px)]">Lesson done.</p>
              <p className="flex items-center gap-2 rounded-full bg-aura-tint px-4 py-2 text-lg font-bold text-aura-deep tabular" aria-live="polite">
                <Icon name="aura" size={20} /> +{aura} Aura
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {S.words.map((w, i) => (
                  <motion.span key={w} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.08 }} className="rounded-full bg-accent-tint px-3 py-1.5 text-sm font-semibold text-accent-deep">
                    {w}
                  </motion.span>
                ))}
              </div>
              <p className="max-w-[36ch] text-[15px] text-mute">That&apos;s {S.words.length} new expressions in under two minutes. Imagine ten minutes a day.</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2.5">
                <ButtonLink href={`/join?accent=${accent}`} size="lg" iconRight="arrowRight">
                  Keep going for free
                </ButtonLink>
                <Button
                  variant="light"
                  size="lg"
                  icon="replay"
                  onClick={() => {
                    setStep(0);
                    setPickA(null);
                    setPickB(null);
                    rec.reset();
                    if (onAccentChange) onAccentChange(accent === "uk" ? "us" : accent === "us" ? "au" : "uk");
                  }}
                >
                  {onAccentChange ? `Try ${ACCENTS[accent === "uk" ? "us" : accent === "us" ? "au" : "uk"].name}` : "Start over"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* feedback + continue */}
      {step < 3 && (
        <div className="mt-2 flex min-h-[64px] flex-wrap items-center justify-between gap-3 border-t border-night/[0.07] pt-4">
          <p className="min-w-0 flex-1 text-[15px]" aria-live="polite">
            {step === 0 && pickA !== null && (okA ? <span className="font-medium text-good">Spot on. {S.listen.why}</span> : <span className="font-medium text-bad">Not quite. Listen again and try another.</span>)}
            {step === 1 && pickB !== null && (okB ? <span className="font-medium text-good">Nailed it. {S.gap.why}</span> : <span className="font-medium text-bad">Close. Try another word.</span>)}
            {step === 2 && rec.state === "idle" && <span className="text-mute">Tap the mic. This preview doesn&apos;t record anything.</span>}
          </p>
          <Button size="lg" disabled={(step === 0 && !okA) || (step === 1 && !okB) || (step === 2 && rec.state !== "done")} onClick={() => setStep((s) => s + 1)} iconRight="arrowRight">
            Continue
          </Button>
        </div>
      )}
    </div>
  );
}
