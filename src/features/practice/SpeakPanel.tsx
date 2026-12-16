"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { AccentId } from "@/design/accents";
import { LiveWave, PlayButton, scoreTone } from "@/design/audio";
import { Icon } from "@/design/icons";
import { ProgressRing } from "@/design/ui";
import { scoreSpeech, type WordScore } from "@/content/scoring";
import { api } from "@/lib/api";
import { useMic, useSpeech } from "@/lib/speech";
import { track } from "@/lib/track";
import type { SpeechResult } from "@/lib/types";

const TIPS: Record<AccentId, string[]> = {
  uk: ["Drop the R at the end: let the vowel trail off.", "Keep the T crisp, not a D.", "Make the vowel a little longer and rounder.", "Lighter stress here; save the punch for the key word."],
  us: ["Tap the T so it sounds like a quick D.", "Keep the R: curl the tongue back slightly.", "Open the vowel more, like in 'cat'.", "Put a bit more stress on this word."],
  au: ["Let the vowel glide: 'day' sounds closer to 'dye'.", "Soften the T between vowels.", "Relax the ending; don't over-pronounce it.", "Let your voice lift a little at the end."],
};

export function tipFor(accent: AccentId, word: string) {
  const i = [...word].reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  return TIPS[accent][i];
}

/** When speech recognition isn't available (or the mic is blocked): type what you said instead. */
export function TypeAnswer({ onSubmit, placeholder = "Type what you said", label = "Check" }: { onSubmit: (text: string) => void; placeholder?: string; label?: string }) {
  const [v, setV] = useState("");
  return (
    <form
      className="flex w-full max-w-[440px] gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) onSubmit(v.trim());
      }}
    >
      <label className="sr-only" htmlFor="typed-answer">
        {placeholder}
      </label>
      <input id="typed-answer" value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} autoComplete="off" className="min-h-12 flex-1 rounded-full bg-white px-4 text-base ring-2 ring-night/10 outline-none ring-inset focus:ring-night" />
      <button type="submit" className="min-h-12 rounded-full bg-night px-5 text-[15px] font-semibold text-white disabled:opacity-50" disabled={!v.trim()}>
        {label}
      </button>
    </form>
  );
}

/**
 * Speaking practice for one phrase: hear the model (normal or slow), record yourself, and see
 * which words landed. Scoring is instant in the browser; signed-in tries are saved (and scored
 * again) on the server, which also counts them towards progress.
 */
export function SpeakPanel({
  text, accent, onScored, size = "md", itemRef, skill = "speaking", save = true,
}: {
  text: string; accent: AccentId; onScored?: (score: number) => void; size?: "md" | "lg";
  /** The content item this phrase comes from, so a poor try lands in revision. */
  itemRef?: string; skill?: "speaking" | "pronunciation"; save?: boolean;
}) {
  const mic = useMic({ accent, maxMs: Math.max(4000, text.length * 160) });
  const model = useSpeech(text, accent, 1);
  const slow = useSpeech(text, accent, 0.7);
  const [result, setResult] = useState<{ words: WordScore[]; score: number } | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [typing, setTyping] = useState(false);
  const started = useRef(0);
  const done = !!result;

  // A finished recording (or typed answer) gets scored.
  useEffect(() => {
    if (mic.state !== "done") return;
    if (mic.needsTyping && !mic.transcript) {
      setTyping(true);
      return;
    }
    const r = scoreSpeech(text, mic.transcript, mic.confidence);
    setResult(r);
    const weak = r.words.findIndex((w) => scoreTone(w.score) !== "good");
    setPick(weak >= 0 ? weak : null);
    onScored?.(Math.round(r.score * 100));
    track("speech_try", { accent, score: Math.round(r.score * 100) });
    if (save) {
      api<SpeechResult>("/api/speech", {
        body: { ref: itemRef ?? null, accent, target: text, transcript: mic.transcript, confidence: mic.confidence, seconds: Math.max(2, (Date.now() - started.current) / 1000), skill },
      }).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mic.state]);

  useEffect(() => {
    if (mic.needsTyping) setTyping(true);
  }, [mic.needsTyping]);

  // A new phrase starts clean.
  useEffect(() => {
    setResult(null);
    setPick(null);
    setTyping(false);
    mic.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const record = () => {
    if (mic.state === "listening") return mic.stop();
    setResult(null);
    setPick(null);
    started.current = Date.now();
    mic.reset();
    setTimeout(mic.start, 30);
  };

  const words = result?.words ?? text.split(/\s+/).map((w) => ({ word: w, score: 0 }));
  const overall = result ? Math.round(result.score * 100) : 0;
  const big = size === "lg";
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <div className="flex items-center gap-2">
        <PlayButton label={`model: “${text}”`} playing={model.playing} onClick={model.toggle} size={48} variant="soft" />
        <PlayButton label={`slowly: “${text}”`} playing={slow.playing} onClick={slow.toggle} size={48} variant="white" slow />
      </div>
      <p className={`voice leading-tight ${big ? "text-[clamp(34px,4.4vw,56px)]" : "text-[clamp(30px,3.6vw,44px)]"}`}>
        {words.map((s, i) => {
          const t = done ? scoreTone(s.score) : null;
          const cls = t === "good" ? "text-good" : t === "warn" ? "text-warn underline decoration-wavy decoration-2 underline-offset-[6px]" : t === "bad" ? "text-bad underline decoration-wavy decoration-2 underline-offset-[6px]" : "";
          return done ? (
            <button key={i} type="button" onClick={() => setPick(i)} aria-pressed={pick === i} aria-label={`${s.word}: ${Math.round(s.score * 100)} out of 100`} className={`mr-[0.22em] rounded-lg px-0.5 ${cls} ${pick === i ? "bg-night/[0.06]" : ""}`}>
              {s.word}
            </button>
          ) : (
            <span key={i} className="mr-[0.22em]">
              {s.word}
            </span>
          );
        })}
      </p>

      <div className="flex min-h-20 w-full max-w-[440px] flex-col items-center justify-center gap-2" aria-live="polite">
        {mic.state === "idle" && !done && !typing && <p className="text-[15px] text-mute">Tap the mic and read it out loud.</p>}
        {mic.state === "listening" && (
          <>
            <LiveWave levels={mic.levels.slice(-30)} height={64} />
            {mic.interim && <p className="text-[15px] text-mute">“{mic.interim}”</p>}
          </>
        )}
        {mic.state === "thinking" && (
          <p className="flex items-center gap-2 text-[15px] text-mute">
            <span className="cf-blink inline-flex gap-1" aria-hidden="true">
              <span className="size-1.5 rounded-full bg-current" />
              <span className="size-1.5 rounded-full bg-current" />
              <span className="size-1.5 rounded-full bg-current" />
            </span>
            Listening back…
          </p>
        )}
        {mic.state === "error" && mic.error && <p className="text-[15px] text-bad">{mic.error}</p>}
        {done && (
          <AnimatePresence mode="wait">
            <motion.div key={pick ?? "all"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex w-full items-center gap-4 rounded-[24px] bg-white p-3 pr-5 text-left ring-1 ring-night/[0.07]">
              <ProgressRing value={overall / 100} size={60} stroke={7} color={overall >= 82 ? "#0B8F5C" : overall >= 65 ? "#B86E00" : "#CC2457"} label={`Score ${overall} out of 100`}>
                <span className="font-bold tabular">{overall}</span>
              </ProgressRing>
              <div className="min-w-0">
                {pick !== null && scoreTone(words[pick].score) !== "good" ? (
                  <>
                    <p className="text-[15px] font-semibold">
                      {words[pick].score === 0 ? `We didn't catch “${words[pick].word.replace(/[.,?!]/g, "")}”` : `“${words[pick].word.replace(/[.,?!]/g, "")}” needs another go`}
                    </p>
                    <p className="text-sm text-mute">{tipFor(accent, words[pick].word)}</p>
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
        {done && mic.transcript && <p className="text-[13px] text-mute">We heard: “{mic.transcript}”</p>}
      </div>

      {typing && !done ? (
        <TypeAnswer onSubmit={(t) => mic.typed(t)} placeholder={mic.recognition ? "Type what you said" : "Type it as you'd say it"} />
      ) : (
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={record}
          disabled={mic.state === "thinking"}
          aria-label={mic.state === "listening" ? "Stop recording" : done ? "Record again" : "Start recording"}
          className={`relative inline-flex size-20 items-center justify-center rounded-full shadow-[0_5px_0_var(--accent-deep)] transition-colors disabled:opacity-60 ${mic.state === "listening" ? "bg-bad text-white" : "bg-accent text-on-accent"}`}
        >
          {mic.state === "listening" && <span className="absolute inset-0 animate-ring rounded-full bg-bad" />}
          <Icon name={mic.state === "listening" ? "stop" : done ? "replay" : "mic"} size={30} className="relative" />
        </motion.button>
      )}
      {!typing && !done && (
        <button type="button" onClick={() => setTyping(true)} className="text-[13px] font-semibold text-mute underline underline-offset-2 hover:text-night">
          Can&apos;t talk right now? Type it instead
        </button>
      )}
      {typing && done && (
        <button type="button" onClick={() => (setTyping(false), setResult(null), mic.reset())} className="text-[13px] font-semibold text-mute underline underline-offset-2 hover:text-night">
          Try with the mic
        </button>
      )}
    </div>
  );
}
