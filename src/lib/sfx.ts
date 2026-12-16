"use client";

/**
 * Little sounds for right answers, misses and finished lessons, made with the Web Audio API (no
 * files to load). Quiet by design, and silent when the learner turns sound effects off.
 */
type Sound = "right" | "wrong" | "done";

let ctx: AudioContext | null = null;
let enabled = true;

/** Set from the learner's settings (see AppShell). */
export function setSoundEffects(on: boolean) {
  enabled = on;
}

const NOTES: Record<Sound, [number, number][]> = {
  // [frequency in Hz, start offset in seconds]
  right: [[659.25, 0], [987.77, 0.08]],
  wrong: [[220, 0], [196, 0.09]],
  done: [[523.25, 0], [659.25, 0.1], [783.99, 0.2], [1046.5, 0.3]],
};

export function play(sound: Sound) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    if (ctx.state === "suspended") void ctx.resume();
    const t0 = ctx.currentTime;
    for (const [freq, at] of NOTES[sound]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = sound === "wrong" ? "triangle" : "sine";
      osc.frequency.value = freq;
      const start = t0 + at;
      const length = sound === "done" ? 0.32 : 0.18;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(sound === "wrong" ? 0.06 : 0.08, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + length + 0.02);
    }
  } catch {
    // Audio isn't essential; ignore devices that refuse it.
  }
}
