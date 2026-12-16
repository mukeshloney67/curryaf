"use client";

/**
 * Audio building blocks: waveforms, the live input meter, play buttons and the "hear it" pill.
 * Real sound and recording live in src/lib/speech.ts.
 */
import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { Icon } from "./icons";
import { useSpeech } from "@/lib/speech";
import type { AccentId } from "./accents";

/* ── Waveform ──────────────────────────────────────────────────────────── */

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Deterministic bar heights for a phrase, shaped like speech (louder mid-word, gaps between words). */
export function barsFor(seed: string, n: number) {
  let x = hash(seed) || 1;
  const rand = () => ((x = Math.imul(x ^ (x >>> 15), 2246822507) ^ Math.imul(x ^ (x >>> 13), 3266489909)), ((x >>> 0) % 1000) / 1000);
  const words = seed.split(/\s+/).filter(Boolean);
  const total = words.reduce((a, w) => a + w.length + 1, 0) || 1;
  const out: number[] = [];
  let pos = 0;
  const marks = words.map((w) => {
    const s = pos / total;
    pos += w.length + 1;
    return [s, (pos - 1) / total];
  });
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const inWord = marks.find(([a, b]) => t >= a && t <= b);
    if (!inWord) {
      out.push(0.1 + rand() * 0.08);
      continue;
    }
    const mid = (t - inWord[0]) / Math.max(0.001, inWord[1] - inWord[0]);
    const env = Math.sin(Math.PI * Math.min(1, Math.max(0, mid)));
    out.push(0.22 + env * (0.45 + rand() * 0.33));
  }
  return out;
}

export function Waveform({
  seed,
  bars = 48,
  progress = 0,
  playing = false,
  height = 44,
  played = "var(--accent)",
  rest = "rgb(23 19 43 / 0.16)",
  className = "",
  onSeek,
}: {
  seed: string;
  bars?: number;
  progress?: number;
  playing?: boolean;
  height?: number;
  played?: string;
  rest?: string;
  className?: string;
  onSeek?: (p: number) => void;
}) {
  const reduce = useReducedMotion();
  const hs = useMemo(() => barsFor(seed, bars), [seed, bars]);
  const head = progress * bars;
  return (
    <div
      className={`flex w-full items-center gap-[3px] ${onSeek ? "cursor-pointer" : ""} ${className}`}
      style={{ height }}
      aria-hidden="true"
      onClick={
        onSeek
          ? (e) => {
              const r = e.currentTarget.getBoundingClientRect();
              onSeek((e.clientX - r.left) / r.width);
            }
          : undefined
      }
    >
      {hs.map((h, i) => {
        const near = playing && !reduce ? Math.max(0, 1 - Math.abs(i - head) / 3) : 0;
        return (
          <span
            key={i}
            className="block min-w-[2px] flex-1 rounded-full"
            style={{
              height: `${Math.min(100, h * 100 * (1 + near * 0.35)).toFixed(1)}%`,
              background: i < head ? played : rest,
              transition: "height 120ms ease-out, background-color 120ms linear",
            }}
          />
        );
      })}
    </div>
  );
}

/** Live input level, newest bar on the right. */
export function LiveWave({ levels, height = 72, color = "var(--accent)", className = "" }: { levels: number[]; height?: number; color?: string; className?: string }) {
  return (
    <div className={`flex w-full items-center justify-center gap-[4px] ${className}`} style={{ height }} aria-hidden="true">
      {levels.map((v, i) => (
        <span key={i} className="block w-[5px] rounded-full" style={{ height: `${Math.max(8, v * 100).toFixed(1)}%`, background: color, opacity: +(0.35 + (i / levels.length) * 0.65).toFixed(2), transition: "height 90ms linear" }} />
      ))}
    </div>
  );
}

/* ── Play button + optional inline waveform ────────────────────────────── */

export function PlayButton({
  label,
  playing,
  onClick,
  size = 48,
  variant = "accent",
  slow,
}: {
  label: string;
  playing: boolean;
  onClick: () => void;
  size?: number;
  variant?: "accent" | "night" | "white" | "soft";
  slow?: boolean;
}) {
  const look = {
    accent: "bg-accent text-on-accent",
    night: "bg-night text-white",
    white: "bg-white text-night ring-2 ring-inset ring-night/10",
    soft: "bg-accent-tint text-accent-deep",
  }[variant];
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={playing ? `Pause ${label}` : `Play ${label}`}
      aria-pressed={playing}
      whileTap={{ scale: 0.9 }}
      transition={{ type: "spring", stiffness: 600, damping: 20 }}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${look}`}
      style={{ width: size, height: size }}
    >
      {playing && <span className="pointer-events-none absolute inset-0 rounded-full bg-current opacity-25 animate-ring" />}
      <Icon name={slow ? "slow" : playing ? "pause" : "play"} size={Math.round(size * (slow ? 0.48 : 0.4))} filled={!slow} stroke={slow ? 2 : undefined} className={!playing && !slow ? "translate-x-[1px]" : ""} />
    </motion.button>
  );
}

/** Just the button: says `text` in the accent's voice. */
export function SayButton({ text, accent, speed = 1, size = 44, variant = "soft", label, slow }: { text: string; accent: AccentId; speed?: number; size?: number; variant?: "accent" | "night" | "white" | "soft"; label?: string; slow?: boolean }) {
  const p = useSpeech(text, accent, speed);
  return <PlayButton label={label ?? text} playing={p.playing} onClick={p.toggle} size={size} variant={variant} slow={slow} />;
}

/** A compact "hear it" pill: play button + waveform, read aloud in the accent's voice. */
export function ClipPlayer({ text, accent = "uk", speed = 1, label, className = "", variant = "accent", bars = 32, height = 34 }: { text: string | string[]; accent?: AccentId; speed?: number; label?: string; className?: string; variant?: "accent" | "night" | "white" | "soft"; bars?: number; height?: number }) {
  const p = useSpeech(text, accent, speed);
  const seed = Array.isArray(text) ? text.join(" ") : text;
  return (
    <div className={`flex min-w-0 items-center gap-3 ${className}`}>
      <PlayButton label={label ?? `“${seed}”`} playing={p.playing} onClick={p.toggle} size={44} variant={variant} />
      <Waveform seed={seed} bars={bars} height={height} progress={p.progress} playing={p.playing} onSeek={p.seek} />
    </div>
  );
}

/** Splits a phrase into words and says which one the playhead is on. */
export function useKaraoke(text: string, progress: number, active: boolean) {
  const words = useMemo(() => text.split(" "), [text]);
  const total = useMemo(() => words.reduce((a, w) => a + w.length + 1, 0), [words]);
  let acc = 0;
  let current = -1;
  if (active || progress > 0) {
    for (let i = 0; i < words.length; i++) {
      acc += words[i].length + 1;
      if (progress * total <= acc) {
        current = i;
        break;
      }
    }
    if (progress >= 1) current = words.length;
  }
  return { words, current };
}

export { scoreTone } from "@/content/scoring";
