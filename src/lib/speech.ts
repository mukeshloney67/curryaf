"use client";

/**
 * Real audio, using what the browser has built in:
 *
 * - Listening: the Web Speech API reads text aloud in a British (en-GB), American (en-US) or
 *   Australian (en-AU) voice. Voices depend on the device; we pick the best one available.
 * - Speaking: the microphone level drives the live waveform, and speech recognition in the same
 *   accent turns what was said into text, which src/content/scoring.ts scores word by word.
 *
 * Where a browser can't do one of these (no voices, or no speech recognition as in Firefox), the
 * hooks say so and the screens offer a fallback: timed playback with a note, or typing.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { AccentId } from "@/design/accents";

export const LANG: Record<AccentId, string> = { uk: "en-GB", us: "en-US", au: "en-AU" };

/* ── Voices ───────────────────────────────────────────────────────── */

let voiceList: SpeechSynthesisVoice[] = [];

export const speechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

function loadVoices() {
  if (!speechSupported()) return [];
  voiceList = window.speechSynthesis.getVoices();
  return voiceList;
}

if (speechSupported()) {
  loadVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
}

const FAVOURITES: Record<AccentId, RegExp> = {
  uk: /(Google UK English|Daniel|Serena|Kate|Arthur|Libby|Sonia|Ryan|Martha|Oliver)/i,
  us: /(Google US English|Samantha|Alex|Aria|Jenny|Guy|Allison|Ava|Evan|Nicky|Zoe)/i,
  au: /(Karen|Catherine|Lee|Natasha|William|Matilda|Google.*Austral)/i,
};

/** Voices for an accent, best first: well-known natural-sounding ones, then any with the right language. */
export function voicesFor(accent: AccentId) {
  const lang = LANG[accent].toLowerCase();
  const list = voiceList.length ? voiceList : loadVoices();
  const score = (v: SpeechSynthesisVoice) => (FAVOURITES[accent].test(v.name) ? 4 : 0) + (/natural|neural|enhanced|premium|online/i.test(v.name) ? 2 : 0);
  return list.filter((v) => v.lang.toLowerCase().replace("_", "-") === lang).sort((a, b) => score(b) - score(a));
}

/* ── Speaking text aloud ──────────────────────────────────────────── */

export type PlayState = "idle" | "playing" | "paused" | "ended";

/** Only one thing plays at a time: starting a new clip stops the last one. */
let stopCurrent: (() => void) | null = null;

/** Roughly how long text takes to say, for progress between word events (and the no-audio fallback). */
const estimateMs = (chars: number, rate: number) => Math.max(900, (chars / 14 / rate) * 1000);

/**
 * Plays one line, or a dialogue (several lines, alternating between two voices where the device
 * has them). Returns playback state for the waveform and buttons.
 */
export function useSpeech(input: string | string[], accent: AccentId, speed = 1) {
  const lines = Array.isArray(input) ? input : [input];
  const key = lines.join("\u0001");
  const [state, setState] = useState<PlayState>("idle");
  const [progress, setProgress] = useState(0);
  const run = useRef(0);
  const raf = useRef(0);
  const total = lines.reduce((a, l) => a + l.length + 1, 0);

  const halt = useCallback((to: PlayState) => {
    run.current++;
    cancelAnimationFrame(raf.current);
    if (speechSupported()) window.speechSynthesis.cancel();
    setState(to);
  }, []);

  const play = useCallback(
    (from = 0) => {
      if (stopCurrent) stopCurrent();
      const me = ++run.current;
      stopCurrent = () => {
        if (run.current === me) halt("paused");
      };
      const offsets: number[] = [];
      lines.reduce((acc, l, i) => ((offsets[i] = acc), acc + l.length + 1), 0);
      // Where to start: the line and word nearest `from`.
      const at = Math.floor(Math.min(0.999, Math.max(0, from)) * total);
      let li = Math.max(0, offsets.findLastIndex((o) => o <= at));
      let cut = at - offsets[li];
      const line = lines[li] ?? "";
      cut = Math.max(0, line.lastIndexOf(" ", cut) + 1);
      if (cut >= line.length) [li, cut] = [li + 1, 0];
      let spoken = (offsets[li] ?? total) + cut;
      setProgress(spoken / total);
      setState("playing");
      const started = performance.now();
      const startAt = spoken;
      const est = estimateMs(total - startAt, speed);
      // Smooth the bar between word events, never running far ahead of the last one heard.
      const tick = () => {
        if (run.current !== me) return;
        const guess = startAt + ((performance.now() - started) / est) * (total - startAt);
        setProgress(Math.min(0.995, Math.max(spoken, Math.min(guess, spoken + 0.12 * total)) / total));
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
      const done = () => {
        if (run.current !== me) return;
        cancelAnimationFrame(raf.current);
        setProgress(1);
        setState("ended");
        stopCurrent = null;
      };
      if (!speechSupported() || !voicesFor(accent).length && !loadVoices().length) {
        // No speech engine: keep the timing so the screen still behaves.
        const t = window.setTimeout(done, est);
        stopCurrent = () => {
          clearTimeout(t);
          if (run.current === me) halt("paused");
        };
        return;
      }
      const synth = window.speechSynthesis;
      synth.cancel();
      const voices = voicesFor(accent);
      for (let i = li; i < lines.length; i++) {
        const text = i === li ? lines[i].slice(cut) : lines[i];
        if (!text.trim()) continue;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = LANG[accent];
        const v = voices.length ? voices[(i % Math.min(2, voices.length))] : null;
        if (v) u.voice = v;
        u.rate = speed;
        const base = offsets[i] + (i === li ? cut : 0);
        u.onboundary = (e) => {
          if (run.current === me) spoken = Math.max(spoken, base + e.charIndex);
        };
        u.onend = () => {
          if (run.current !== me) return;
          spoken = offsets[i] + lines[i].length;
          if (i === lines.length - 1) done();
        };
        u.onerror = (e) => {
          if (run.current === me && e.error !== "interrupted" && e.error !== "canceled") done();
        };
        synth.speak(u);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, accent, speed, total, halt],
  );

  const pause = useCallback(() => halt("paused"), [halt]);
  const toggle = useCallback(() => (state === "playing" ? pause() : play(state === "ended" ? 0 : progress)), [state, pause, play, progress]);
  const seek = useCallback((p: number) => play(p), [play]);

  // A new text resets; leaving the screen stops the sound.
  useEffect(() => {
    halt("idle");
    setProgress(0);
  }, [key, accent, halt]);
  useEffect(() => () => halt("idle"), [halt]);

  return { state, progress, playing: state === "playing", play, pause, toggle, seek, stop: pause };
}

/* ── Listening to the learner ─────────────────────────────────────── */

type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type RecognitionCtor = new () => Recognition;

export function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type MicState = "idle" | "listening" | "thinking" | "done" | "error";

/** The local edition runs in a frame that can't use the microphone, so it goes straight to typing. */
const NO_MIC = process.env.NEXT_PUBLIC_LOCAL === "1";

const QUIET = () => Array(36).fill(0.06) as number[];

const ERRORS: Record<string, string> = {
  "not-allowed": "CurryAF can't use your microphone. Allow it in your browser's address bar, or type your answer instead.",
  "service-not-allowed": "Speech recognition is switched off in this browser. Type your answer instead.",
  "no-speech": "We didn't hear anything. Try again, a little closer to the mic.",
  "audio-capture": "No microphone found. Plug one in, or type your answer instead.",
  network: "Speech recognition needs an internet connection. Type your answer instead.",
};

/**
 * Records the learner: live level for the waveform, and speech recognition in the accent's
 * language. When recognition isn't available, recording still shows the level, then asks the
 * learner to type what they said.
 */
export function useMic({ accent, maxMs = 8000, continuous = false }: { accent: AccentId; maxMs?: number; continuous?: boolean }) {
  const [state, setState] = useState<MicState>("idle");
  const [levels, setLevels] = useState<number[]>(QUIET);
  const [elapsed, setElapsed] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [confidence, setConfidence] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [needsTyping, setNeedsTyping] = useState(false);
  const parts = useRef<{ text: string; conf: number }[]>([]);
  const rec = useRef<Recognition | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const raf = useRef(0);
  const timer = useRef(0);
  const live = useRef(false);

  const cleanup = useCallback(() => {
    cancelAnimationFrame(raf.current);
    clearTimeout(timer.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    audio.current?.close().catch(() => undefined);
    audio.current = null;
    setLevels(QUIET());
  }, []);

  const finish = useCallback(() => {
    if (!live.current) return;
    live.current = false;
    cleanup();
    const text = parts.current.map((p) => p.text).join(" ").replace(/\s+/g, " ").trim();
    const conf = parts.current.length ? parts.current.reduce((a, p) => a + (p.conf || 0.85), 0) / parts.current.length : 1;
    setTranscript(text);
    setConfidence(conf);
    setInterim("");
    if (text) setState("done");
    else if (!rec.current) {
      setNeedsTyping(true);
      setState("done");
    } else setState((s) => (s === "error" ? s : (setError(ERRORS["no-speech"]), "error")));
    rec.current = null;
  }, [cleanup]);

  const stop = useCallback(() => {
    if (!live.current) return;
    if (rec.current) {
      setState("thinking");
      try {
        rec.current.stop();
      } catch {
        finish();
      }
      // Some browsers never call onend after stop(); don't wait forever.
      window.setTimeout(finish, 2500);
    } else finish();
  }, [finish]);

  const start = useCallback(async () => {
    if (live.current) return;
    parts.current = [];
    setTranscript("");
    setInterim("");
    setError(null);
    setNeedsTyping(false);
    setElapsed(0);
    if (NO_MIC) {
      setNeedsTyping(true);
      setState("done");
      return;
    }
    live.current = true;
    setState("listening");
    // The level meter.
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (!live.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      const ctx = new AudioContext();
      audio.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(s).connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);
      const began = performance.now();
      const loop = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        const rms = Math.sqrt(sum / buf.length);
        setLevels((l) => [...l.slice(1), Math.max(0.06, Math.min(1, rms * 5))]);
        setElapsed(performance.now() - began);
        raf.current = requestAnimationFrame(loop);
      };
      raf.current = requestAnimationFrame(loop);
    } catch (e) {
      live.current = false;
      cleanup();
      const name = (e as { name?: string })?.name;
      setError(name === "NotFoundError" ? ERRORS["audio-capture"] : ERRORS["not-allowed"]);
      setState("error");
      return;
    }
    // The words.
    const Ctor = recognitionCtor();
    if (Ctor) {
      const r = new Ctor();
      r.lang = LANG[accent];
      r.interimResults = true;
      r.continuous = continuous;
      r.maxAlternatives = 1;
      r.onresult = (e) => {
        let live = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          const alt = res[0];
          if (res.isFinal) parts.current.push({ text: alt.transcript, conf: alt.confidence });
          else live += alt.transcript;
        }
        setInterim([...parts.current.map((p) => p.text), live].join(" ").trim());
      };
      r.onerror = (e) => {
        if (e.error === "aborted") return;
        if (e.error === "no-speech" && parts.current.length) return;
        if (ERRORS[e.error] && e.error !== "no-speech") {
          setError(ERRORS[e.error]);
          setNeedsTyping(true);
        }
      };
      r.onend = () => finish();
      rec.current = r;
      try {
        r.start();
      } catch {
        rec.current = null;
      }
    } else {
      rec.current = null;
    }
    timer.current = window.setTimeout(stop, maxMs);
  }, [accent, continuous, maxMs, cleanup, finish, stop]);

  const reset = useCallback(() => {
    live.current = false;
    try {
      rec.current?.abort();
    } catch {}
    rec.current = null;
    cleanup();
    parts.current = [];
    setTranscript("");
    setInterim("");
    setError(null);
    setNeedsTyping(false);
    setElapsed(0);
    setState("idle");
  }, [cleanup]);

  /** For browsers without recognition (or by choice): use typed text as what was said. */
  const typed = useCallback((text: string) => {
    setTranscript(text.trim());
    setConfidence(1);
    setError(null);
    setNeedsTyping(false);
    setState("done");
  }, []);

  useEffect(() => () => {
    live.current = false;
    try {
      rec.current?.abort();
    } catch {}
    cleanup();
  }, [cleanup]);

  return {
    state, levels, elapsed, transcript, interim, confidence, error, needsTyping,
    recognition: !!recognitionCtor(),
    start, stop, reset, typed,
    toggle: state === "listening" ? stop : start,
  };
}
