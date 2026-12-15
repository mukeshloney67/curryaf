"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import type { AccentId } from "@/design/accents";
import { fakeScores, LiveWave, PlayButton, scoreTone, usePlayback, useRecorder, Waveform } from "@/design/audio";
import { Icon } from "@/design/icons";
import { ProgressRing } from "@/design/ui";

const TIPS: Record<AccentId, string[]> = {
  uk: ["Drop the R at the end: let the vowel trail off.", "Keep the T crisp, not a D.", "Make the vowel a little longer and rounder.", "Lighter stress here; save the punch for the key word."],
  us: ["Tap the T so it sounds like a quick D.", "Keep the R: curl the tongue back slightly.", "Open the vowel more, like in 'cat'.", "Put a bit more stress on this word."],
  au: ["Let the vowel glide: 'day' sounds closer to 'dye'.", "Soften the T between vowels.", "Relax the ending; don't over-pronounce it.", "Let your voice lift a little at the end."],
};

export function tipFor(accent: AccentId, word: string) {
  const i = [...word].reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  return TIPS[accent][i];
}

/**
 * Simulated speaking practice: hear the model, record, see which words landed.
 * No microphone is used; levels and scores are generated in the browser.
 */
export function SpeakPanel({ text, accent, onScored, size = "md" }: { text: string; accent: AccentId; onScored?: (score: number) => void; size?: "md" | "lg" }) {
  const rec = useRecorder({ maxMs: 3400 });
  const model = usePlayback(Math.max(1600, text.length * 70));
  const slow = usePlayback(Math.max(2600, text.length * 120));
  const [attempt, setAttempt] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const scores = fakeScores(text, attempt);
  const overall = Math.round((scores.reduce((a, s) => a + s.score, 0) / scores.length) * 100);
  const done = rec.state === "done";

  useEffect(() => {
    if (done) {
      onScored?.(overall);
      const weak = scores.findIndex((s) => scoreTone(s.score) !== "good");
      setPick(weak >= 0 ? weak : null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const big = size === "lg";
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <div className="flex items-center gap-2">
        <PlayButton label={`model: “${text}”`} playing={model.playing} onClick={model.toggle} size={48} variant="soft" />
        <PlayButton label={`slowly: “${text}”`} playing={slow.playing} onClick={slow.toggle} size={48} variant="white" slow />
      </div>
      <p className={`voice leading-tight ${big ? "text-[clamp(34px,4.4vw,56px)]" : "text-[clamp(30px,3.6vw,44px)]"}`}>
        {scores.map((s, i) => {
          const t = done ? scoreTone(s.score) : null;
          const cls = t === "good" ? "text-good" : t === "warn" ? "text-warn underline decoration-wavy decoration-2 underline-offset-[6px]" : t === "bad" ? "text-bad underline decoration-wavy decoration-2 underline-offset-[6px]" : "";
          return done ? (
            <button key={i} type="button" onClick={() => setPick(i)} aria-pressed={pick === i} className={`mr-[0.22em] rounded-lg px-0.5 ${cls} ${pick === i ? "bg-night/[0.06]" : ""}`}>
              {s.word}
            </button>
          ) : (
            <span key={i} className="mr-[0.22em]">
              {s.word}
            </span>
          );
        })}
      </p>

      <div className="flex min-h-20 w-full max-w-[440px] items-center justify-center" aria-live="polite">
        {rec.state === "idle" && <p className="text-[15px] text-mute">Tap the mic and read it out loud.</p>}
        {rec.state === "listening" && <LiveWave levels={rec.levels.slice(-30)} height={72} />}
        {rec.state === "thinking" && (
          <p className="flex items-center gap-2 text-[15px] text-mute">
            <span className="cf-blink inline-flex gap-1" aria-hidden="true">
              <span className="size-1.5 rounded-full bg-current" />
              <span className="size-1.5 rounded-full bg-current" />
              <span className="size-1.5 rounded-full bg-current" />
            </span>
            Listening back…
          </p>
        )}
        {done && (
          <AnimatePresence mode="wait">
            <motion.div key={pick ?? "all"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex w-full items-center gap-4 rounded-[24px] bg-white p-3 pr-5 text-left ring-1 ring-night/[0.07]">
              <ProgressRing value={overall / 100} size={60} stroke={7} color={overall >= 82 ? "#0B8F5C" : "#B86E00"} label={`Score ${overall} out of 100`}>
                <span className="font-bold tabular">{overall}</span>
              </ProgressRing>
              <div className="min-w-0">
                {pick !== null && scoreTone(scores[pick].score) !== "good" ? (
                  <>
                    <p className="text-[15px] font-semibold">“{scores[pick].word.replace(/[.,?!]/g, "")}” needs another go</p>
                    <p className="text-sm text-mute">{tipFor(accent, scores[pick].word)}</p>
                  </>
                ) : (
                  <>
                    <p className="text-[15px] font-semibold">{overall >= 90 ? "Spot on." : overall >= 82 ? "Sounds natural." : "Nearly there."}</p>
                    <p className="text-sm text-mute">{overall >= 82 ? "Every word landed. Nice one." : "Tap an underlined word for a tip."}</p>
                  </>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <div className="flex items-center gap-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            if (done) {
              setAttempt((a) => a + 1);
              rec.reset();
              setTimeout(rec.start, 60);
              return;
            }
            rec.toggle();
          }}
          disabled={rec.state === "thinking"}
          aria-label={rec.state === "listening" ? "Stop recording" : done ? "Record again" : "Start recording"}
          className={`relative inline-flex size-20 items-center justify-center rounded-full shadow-[0_5px_0_var(--accent-deep)] transition-colors disabled:opacity-60 ${rec.state === "listening" ? "bg-bad text-white" : "bg-accent text-on-accent"}`}
        >
          {rec.state === "listening" && <span className="absolute inset-0 animate-ring rounded-full bg-bad" />}
          <Icon name={rec.state === "listening" ? "stop" : done ? "replay" : "mic"} size={30} className="relative" />
        </motion.button>
      </div>
      {done && (
        <div className="flex w-full max-w-[440px] items-center gap-3 rounded-2xl bg-night/[0.04] p-2.5">
          <span className="text-xs font-semibold text-mute">You</span>
          <Waveform seed={text + attempt} bars={36} height={26} progress={1} played="var(--accent)" />
        </div>
      )}
      <p className="sr-only">Recording is simulated in this prototype. No microphone is used.</p>
      <p className="flex items-center gap-1.5 text-xs text-faint">
        <Icon name="info" size={13} /> Simulated: no microphone is used in this preview.
      </p>
    </div>
  );
}
