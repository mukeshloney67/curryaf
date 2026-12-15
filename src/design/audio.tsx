"use client";

/**
 * Simulated audio for the Phase 1 prototype.
 * Playback is a timer that drives waveforms and word highlighting; recording is a fake
 * microphone level. No sound is played, no microphone is opened and no speech service is
 * called. Phase 2 swaps these hooks for real audio and speech assessment.
 */
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";

/* ── One sound at a time ───────────────────────────────────────────────── */
let stopCurrent: (() => void) | null = null;

export type PlayState = "idle" | "playing" | "paused" | "ended";

/** A pretend clip of `ms` milliseconds. Speed 0.75 makes it last longer. */
export function usePlayback(ms: number, speed = 1) {
  const [state, setState] = useState<PlayState>("idle");
  const [progress, setProgress] = useState(0);
  const raf = useRef(0);
  const last = useRef(0);
  const prog = useRef(0);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const stop = useCallback((to: PlayState = "paused") => {
    cancelAnimationFrame(raf.current);
    setState(to);
  }, []);

  const tick = useCallback(
    (t: number) => {
      const dt = t - last.current;
      last.current = t;
      prog.current = Math.min(1, prog.current + (dt * speedRef.current) / ms);
      setProgress(prog.current);
      if (prog.current >= 1) {
        stopCurrent = null;
        stop("ended");
        return;
      }
      raf.current = requestAnimationFrame(tick);
    },
    [ms, stop],
  );

  const play = useCallback(() => {
    if (stopCurrent) stopCurrent();
    if (prog.current >= 1) prog.current = 0;
    stopCurrent = () => stop("paused");
    last.current = performance.now();
    setState("playing");
    raf.current = requestAnimationFrame(tick);
  }, [tick, stop]);

  const pause = useCallback(() => {
    stopCurrent = null;
    stop("paused");
  }, [stop]);

  const reset = useCallback(() => {
    cancelAnimationFrame(raf.current);
    prog.current = 0;
    setProgress(0);
    setState("idle");
  }, []);

  const seek = useCallback((p: number) => {
    prog.current = Math.max(0, Math.min(1, p));
    setProgress(prog.current);
  }, []);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const playing = state === "playing";
  return { state, playing, progress, play, pause, reset, seek, toggle: playing ? pause : play, seconds: (ms / 1000) / speed };
}

/* ── Fake microphone ───────────────────────────────────────────────────── */

export type RecState = "idle" | "listening" | "thinking" | "done";

/** Pretend recording: a live level for the waveform, then a short "checking" beat. */
export function useRecorder({ maxMs = 4200, thinkMs = 1100 }: { maxMs?: number; thinkMs?: number } = {}) {
  const [state, setState] = useState<RecState>("idle");
  const [levels, setLevels] = useState<number[]>(() => Array(36).fill(0.06));
  const [elapsed, setElapsed] = useState(0);
  const timers = useRef<number[]>([]);
  const raf = useRef(0);
  const started = useRef(0);

  const clear = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
    cancelAnimationFrame(raf.current);
  };

  const finish = useCallback(() => {
    clear();
    setState("thinking");
    setLevels((l) => l.map(() => 0.06));
    timers.current.push(window.setTimeout(() => setState("done"), thinkMs));
  }, [thinkMs]);

  const start = useCallback(() => {
    clear();
    if (stopCurrent) stopCurrent();
    setState("listening");
    started.current = performance.now();
    let phase = 0;
    const loop = () => {
      phase += 0.35;
      const t = performance.now() - started.current;
      // syllable-ish bursts with pauses between words
      const syll = Math.max(0, Math.sin(phase)) * (0.55 + Math.random() * 0.45);
      const gap = Math.sin(t / 380) > -0.55 ? 1 : 0.15;
      const v = Math.max(0.06, Math.min(1, syll * gap));
      setLevels((l) => [...l.slice(1), v]);
      setElapsed(t);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    timers.current.push(window.setTimeout(finish, maxMs));
  }, [finish, maxMs]);

  const reset = useCallback(() => {
    clear();
    setState("idle");
    setElapsed(0);
    setLevels(Array(36).fill(0.06));
  }, []);

  useEffect(() => clear, []);

  return { state, levels, elapsed, start, stop: finish, reset, toggle: state === "listening" ? finish : start };
}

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

/** A compact "hear it" pill: play button + waveform + duration. */
export function ClipPlayer({ text, label, ms = 2400, className = "", variant = "accent", bars = 32, height = 34 }: { text: string; label?: string; ms?: number; className?: string; variant?: "accent" | "night" | "white" | "soft"; bars?: number; height?: number }) {
  const p = usePlayback(ms);
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <PlayButton label={label ?? `“${text}”`} playing={p.playing} onClick={p.toggle} size={44} variant={variant} />
      <Waveform seed={text} bars={bars} height={height} progress={p.progress} playing={p.playing} onSeek={p.seek} />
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

/** Pretend pronunciation scores, stable for a phrase. Most words land; one or two need work. */
export function fakeScores(text: string, attempt = 0) {
  const words = text.split(" ");
  let x = hash(text + attempt) || 7;
  const rnd = () => ((x = (x * 1103515245 + 12345) >>> 0), (x % 1000) / 1000);
  const weakA = Math.floor(rnd() * words.length);
  const weakB = attempt === 0 && words.length > 4 ? Math.floor(rnd() * words.length) : -1;
  return words.map((w, i) => {
    const base = i === weakA ? 0.55 + rnd() * 0.15 : i === weakB ? 0.7 + rnd() * 0.1 : 0.84 + rnd() * 0.16;
    const bonus = attempt * 0.12;
    return { word: w, score: Math.min(1, base + (i === weakA ? bonus * 2 : bonus)) };
  });
}

export const scoreTone = (s: number) => (s >= 0.82 ? "good" : s >= 0.65 ? "warn" : "bad") as "good" | "warn" | "bad";
