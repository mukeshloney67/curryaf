"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { AccentMark, Mascot, type Mood } from "@/design/brand";
import { LiveWave, PlayButton, scoreTone, useKaraoke, Waveform } from "@/design/audio";
import { scoreSpeech } from "@/content/scoring";
import { useMic, useSpeech } from "@/lib/speech";
import { Icon } from "@/design/icons";
import { ParallaxBox, Scene } from "@/design/scenes";
import { ProgressRing } from "@/design/ui";

const POSTMARK: Record<AccentId, string> = { uk: "LONDON · ENGLAND ·", us: "NEW YORK · NY · USA ·", au: "SYDNEY · NSW · AUS ·" };

/** Little perforated stamp with the accent's landmark. */
export function Stamp({ id }: { id: AccentId }) {
  return (
    <div className="relative rotate-[4deg] bg-white p-[5px] shadow-[0_6px_14px_-6px_rgb(23_19_43/0.4)] [mask:radial-gradient(circle_at_center,#000_0_100%)]" aria-hidden="true">
      <div className="flex size-14 items-center justify-center border-2 border-dotted border-night/30 bg-accent-tint text-accent-deep sm:size-16" data-accent={id}>
        <AccentMark id={id} size={34} />
      </div>
    </div>
  );
}

function Postmark({ id }: { id: AccentId }) {
  return (
    <svg viewBox="0 0 100 100" className="size-[86px] -rotate-12 text-night/55" aria-hidden="true">
      <defs>
        <path id={`pm-${id}`} d="M50 50m-36 0a36 36 0 1 1 72 0a36 36 0 1 1-72 0" />
      </defs>
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="26" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text fontSize="10.5" fontWeight="700" fill="currentColor" letterSpacing="1.5" fontFamily="var(--font-lexend)">
        <textPath href={`#pm-${id}`}>{POSTMARK[id]}</textPath>
      </text>
      <text x="50" y="55" textAnchor="middle" fontSize="13" fontWeight="800" fill="currentColor" fontFamily="var(--font-lexend)">
        2026
      </text>
    </svg>
  );
}

/**
 * The hero postcard: a scene, an expression in the accent's own typeface, the phrase read aloud
 * in the accent, and a real speaking check (microphone and speech recognition, nothing saved).
 */
export function PhraseCard({ id, active = true }: { id: AccentId; active?: boolean }) {
  const A = ACCENTS[id];
  const [slow, setSlow] = useState(false);
  const play = useSpeech(A.sample.text, id, slow ? 0.7 : 1);
  const rec = useMic({ accent: id, maxMs: 5000 });
  const k = useKaraoke(A.sample.text, play.progress, play.playing);
  const result = useMemo(() => (rec.state === "done" && rec.transcript ? scoreSpeech(A.sample.text, rec.transcript, rec.confidence) : null), [rec.state, rec.transcript, rec.confidence, A.sample.text]);
  const scores = result?.words ?? [];
  const avg = result?.score ?? 0;

  const mood: Mood = play.playing ? "talk" : rec.state === "listening" ? "wow" : result ? (avg > 0.8 ? "grin" : "smile") : "smile";

  return (
    <article data-accent={id} className="relative flex h-full flex-col overflow-hidden rounded-[34px] bg-white shadow-float ring-1 ring-night/[0.06]" aria-label={`${A.long} postcard`}>
      <ParallaxBox className="relative h-[44%] shrink-0 overflow-hidden">
        <Scene id={id} />
        <div className="absolute top-4 right-4">
          <Stamp id={id} />
        </div>
        <div className="absolute top-3 right-[76px] hidden sm:block">
          <Postmark id={id} />
        </div>
        <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1.5 text-[13px] font-semibold text-night">
          {A.long}
        </span>
        <div className="absolute -bottom-3 left-3">
          <motion.div key={id} initial={active ? { y: 60, rotate: -12, opacity: 0 } : false} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16, delay: 0.15 }}>
            <Mascot accent={id} mood={mood} size={92} label={`Chatni the mascot, dressed for ${A.long}`} />
          </motion.div>
        </div>
      </ParallaxBox>

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-5 sm:p-6">
        {/* the phrase */}
        <p className="voice text-[clamp(28px,3.3vw,40px)] leading-[1.08] text-night" style={id === "us" ? { fontSize: "clamp(34px,4vw,50px)", lineHeight: 0.98 } : id === "au" ? { fontSize: "clamp(24px,2.7vw,33px)" } : undefined}>
          {k.words.map((w, i) => {
            const s = result ? scores[i] : null;
            const tone = s ? scoreTone(s.score) : null;
            return (
              <span key={i}>
                <span
                  className={`rounded-md transition-colors duration-150 ${i === k.current ? "bg-accent text-on-accent" : ""} ${
                    tone === "good" ? "text-good" : tone === "warn" ? "text-warn underline decoration-wavy decoration-2 underline-offset-4" : tone === "bad" ? "text-bad underline decoration-wavy decoration-2 underline-offset-4" : ""
                  }`}
                >
                  {w}
                </span>{" "}
              </span>
            );
          })}
        </p>
        <p className="text-[15px] text-mute">
          <span className="font-semibold text-night">Means:</span> {A.sample.meaning}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="rounded-full bg-accent-tint px-2.5 py-1 font-medium text-accent-deep">{A.sample.ipa}</span>
          <span className="rounded-full bg-mist px-2.5 py-1 font-medium text-mute">{A.sample.when}</span>
        </div>

        <div className="mt-auto">
          <AnimatePresence mode="wait" initial={false}>
            {rec.state === "idle" && (
              <motion.div key="idle" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex items-center gap-3">
                <PlayButton label={`“${A.sample.text}” in ${A.long}`} playing={play.playing} onClick={play.toggle} size={50} />
                <Waveform seed={A.sample.text} bars={30} height={36} progress={play.progress} playing={play.playing} onSeek={play.seek} />
                <button
                  type="button"
                  onClick={() => setSlow((s) => !s)}
                  aria-pressed={slow}
                  aria-label="Slow playback"
                  title="Slow playback"
                  className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors ${slow ? "bg-night text-white" : "bg-mist text-night hover:bg-line"}`}
                  disabled={!active}
                >
                  <Icon name="slow" size={20} />
                </button>
                <motion.button
                  type="button"
                  onClick={() => rec.start()}
                  whileTap={{ scale: 0.92 }}
                  className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-night pr-4 pl-3.5 text-[15px] font-semibold text-white shadow-[0_4px_0_var(--primary-ledge)]"
                  disabled={!active}
                >
                  <Icon name="mic" size={19} />
                  <span className="hidden xs:inline">Say it</span>
                </motion.button>
              </motion.div>
            )}
            {rec.state === "listening" && (
              <motion.div key="rec" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex items-center gap-3">
                <button type="button" onClick={rec.stop} className="relative inline-flex size-[50px] shrink-0 items-center justify-center rounded-full bg-bad text-white" aria-label="Stop recording">
                  <span className="absolute inset-0 animate-ring rounded-full bg-bad" />
                  <Icon name="stop" size={18} />
                </button>
                <LiveWave levels={rec.levels.slice(-26)} height={40} color="var(--accent)" />
                <span className="shrink-0 text-sm font-semibold text-mute tabular" aria-live="polite">
                  Listening
                </span>
              </motion.div>
            )}
            {rec.state === "thinking" && (
              <motion.div key="think" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-[50px] items-center gap-3 text-[15px] font-semibold text-mute" aria-live="polite">
                <span className="flex gap-1" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-2.5 rounded-full bg-accent animate-typing" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </span>
                Checking your pronunciation
              </motion.div>
            )}
            {(rec.state === "error" || (rec.state === "done" && !result)) && (
              <motion.div key="err" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-3">
                <p className="min-w-0 flex-1 text-sm leading-snug text-mute" aria-live="polite">
                  {rec.error ?? "This browser can't check speech. Try Chrome, Edge or Safari, or try the full lesson."}
                </p>
                <button type="button" onClick={rec.reset} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-mist hover:bg-line" aria-label="Back">
                  <Icon name="replay" size={20} />
                </button>
              </motion.div>
            )}
            {result && (
              <motion.div key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-3">
                <ProgressRing value={avg} size={54} stroke={6} color={avg > 0.8 ? "#0B8F5C" : "#B86E00"} label={`${Math.round(avg * 100)} percent match`}>
                  <span className="text-sm font-bold tabular">{Math.round(avg * 100)}</span>
                </ProgressRing>
                <div className="min-w-0 flex-1 text-sm leading-snug" aria-live="polite">
                  <p className="font-semibold">{avg > 0.8 ? "Sounds natural." : "Nearly there."}</p>
                  <p className="truncate text-mute">We heard: “{rec.transcript}”</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    rec.reset();
                    setTimeout(rec.start, 30);
                  }}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-mist hover:bg-line"
                  aria-label="Try again"
                >
                  <Icon name="replay" size={20} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </article>
  );
}
