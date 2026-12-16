"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { PlayButton, Waveform } from "@/design/audio";
import { Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Confetti, Sheet } from "@/design/overlay";
import { Button, ButtonLink, IconButton, ProgressBar } from "@/design/ui";
import { KIND, type Lesson } from "@/content/curriculum";
import { KineticText } from "@/design/kinetic";
import { api, errorText } from "@/lib/api";
import { refreshProgress, useLearner, useSaved } from "@/lib/session";
import { play as sfx } from "@/lib/sfx";
import { useSpeech } from "@/lib/speech";
import { track } from "@/lib/track";
import type { LessonData, LessonResult } from "@/lib/types";
import { SpeakPanel } from "../practice/SpeakPanel";
import { Medal } from "../progress/widgets";

type Step = LessonData["steps"][number];
type Card = LessonData["cards"][string];

const PRAISE: Record<AccentId, string[]> = {
  uk: ["Brilliant!", "Spot on.", "Lovely stuff.", "Nailed it."],
  us: ["Awesome!", "Nice!", "You got it.", "Crushed it."],
  au: ["Too easy!", "Ripper!", "Good on ya.", "Bang on."],
};

/** Steps answered by picking an option and pressing Check. */
const isPick = (s: Step): s is Extract<Step, { t: "listen" | "gap" | "choice" }> => s.t === "listen" || s.t === "gap" || s.t === "choice";

const WHAT: Partial<Record<Step["t"], string>> = { listen: "listen to a clip", card: "learn new words", match: "match expressions", gap: "fill a gap", choice: "pick the right reply", speak: "say something out loud" };

function outline(steps: Step[]) {
  const parts = [...new Set(steps.map((s) => WHAT[s.t]).filter(Boolean))] as string[];
  if (!parts.length) return "";
  const s = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
  return s[0].toUpperCase() + s.slice(1) + ".";
}

function Option({ text, state, onClick, disabled }: { text: string; state: "idle" | "picked" | "right" | "wrong"; onClick: () => void; disabled?: boolean }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={state === "picked"}
      animate={state === "wrong" ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
      transition={{ duration: 0.4 }}
      className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-[20px] px-5 text-left text-[17px] font-medium ring-2 ring-inset transition-colors ${
        state === "right" ? "bg-good-tint text-good ring-good" : state === "wrong" ? "bg-bad-tint text-bad ring-bad" : state === "picked" ? "bg-accent-tint ring-accent" : "bg-white ring-night/10 hover:ring-night/30"
      }`}
    >
      {text}
      {(state === "right" || state === "wrong") && <Icon name={state === "right" ? "check" : "x"} size={20} />}
    </motion.button>
  );
}

/** Pairs to match. Reports how many wrong tries it took once everything is matched. */
function Match({ pairs, onDone }: { pairs: [string, string][]; onDone: (misses: number) => void }) {
  // A fixed shuffle so no meaning sits next to its expression.
  const right = useMemo(() => {
    const order = pairs.length === 4 ? [2, 0, 3, 1] : pairs.map((_, k) => (k + 1) % pairs.length);
    return order.map((k) => pairs[k][1]);
  }, [pairs]);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [miss, setMiss] = useState<[number, number] | null>(null);
  const misses = useRef(0);
  useEffect(() => {
    if (a === null || b === null) return;
    if (pairs[a][1] === right[b]) {
      setMatched((m) => [...m, a]);
      setA(null);
      setB(null);
    } else {
      misses.current++;
      setMiss([a, b]);
      const t = setTimeout(() => {
        setMiss(null);
        setA(null);
        setB(null);
      }, 600);
      return () => clearTimeout(t);
    }
  }, [a, b, pairs, right]);
  useEffect(() => {
    if (pairs.length && matched.length === pairs.length) onDone(misses.current);
  }, [matched, pairs.length, onDone]);
  const cell = (on: boolean, done: boolean, bad: boolean) =>
    `flex min-h-16 w-full items-center rounded-[18px] px-4 text-left text-[15px] font-semibold ring-2 ring-inset transition ${done ? "bg-good-tint text-good ring-good/40 opacity-60" : bad ? "bg-bad-tint text-bad ring-bad" : on ? "bg-accent-tint ring-accent" : "bg-white ring-night/10 hover:ring-night/30"}`;
  return (
    <div className="grid grid-cols-2 gap-3">
      <ul className="flex flex-col gap-3" aria-label="Expressions">
        {pairs.map((p, i) => (
          <li key={i}>
            <motion.button type="button" disabled={matched.includes(i)} onClick={() => setA(i)} aria-pressed={a === i} animate={miss?.[0] === i ? { x: [0, -6, 6, 0] } : {}} className={cell(a === i, matched.includes(i), miss?.[0] === i)}>
              <span className="voice text-[18px] leading-tight">{p[0]}</span>
            </motion.button>
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-3" aria-label="Meanings">
        {right.map((m, i) => {
          const done = matched.some((k) => pairs[k][1] === m);
          return (
            <li key={i}>
              <motion.button type="button" disabled={done} onClick={() => setB(i)} aria-pressed={b === i} animate={miss?.[1] === i ? { x: [0, 6, -6, 0] } : {}} className={cell(b === i, done, miss?.[1] === i)}>
                {m}
              </motion.button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Flashcard({ card, accent, speed }: { card: Card; accent: AccentId; speed: number }) {
  const [flip, setFlip] = useState(false);
  const p = useSpeech(card.word, accent, speed);
  const { isSaved, toggle } = useSaved();
  const saved = isSaved(card.id);
  return (
    <div className="flex flex-col items-center gap-5">
      <button type="button" onClick={() => setFlip((f) => !f)} aria-label={flip ? `Show the word ${card.word}` : `Show what ${card.word} means`} className="relative h-[300px] w-full max-w-[460px] [perspective:1200px]">
        <motion.div className="relative h-full w-full [transform-style:preserve-3d]" animate={{ rotateY: flip ? 180 : 0 }} transition={{ type: "spring", stiffness: 220, damping: 24 }}>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[32px] bg-accent p-6 text-center text-on-accent shadow-lift [backface-visibility:hidden]">
            <span className="voice text-[clamp(36px,6vw,60px)] leading-none">{card.word}</span>
            {card.ipa && <span className="text-[15px] opacity-80">{card.ipa}</span>}
            <span className="mt-6 text-sm font-semibold opacity-80">Tap to flip</span>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[32px] bg-white p-8 text-center shadow-lift ring-2 ring-accent [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <span className="text-2xl font-semibold">{card.meaning}</span>
            {card.example && <span className="text-[17px] text-night/75">“{card.example}”</span>}
            {card.elsewhere && <span className="mt-2 rounded-full bg-accent-tint px-3 py-1 text-sm font-semibold text-accent-deep">{card.elsewhere}</span>}
          </div>
        </motion.div>
      </button>
      <div className="flex items-center gap-3">
        <PlayButton label={`“${card.word}” in ${ACCENTS[accent].long}`} playing={p.playing} onClick={p.toggle} size={52} />
        <Button variant={saved ? "soft" : "light"} icon="bookmark" onClick={() => toggle(card.id)} aria-pressed={saved}>
          {saved ? "Saved" : "Save"}
        </Button>
      </div>
    </div>
  );
}

function ListenClip({ text, accent, speed, reveal }: { text: string; accent: AccentId; speed: number; reveal: boolean }) {
  const play = useSpeech(text, accent, speed);
  const slow = useSpeech(text, accent, Math.min(speed, 0.75));
  return (
    <div className="flex items-center gap-4 rounded-[28px] bg-accent-tint p-4">
      <PlayButton label="the clip" playing={play.playing} onClick={play.toggle} size={64} />
      <div className="min-w-0 flex-1">
        <Waveform seed={text} bars={44} height={48} progress={play.playing ? play.progress : slow.progress} playing={play.playing || slow.playing} onSeek={play.seek} />
        <p className={`mt-2 text-[15px] font-medium transition-opacity ${reveal ? "opacity-100" : "opacity-0"}`} aria-hidden={!reveal}>
          “{text}”
        </p>
      </div>
      <PlayButton label="the clip slowly" playing={slow.playing} onClick={slow.toggle} size={44} variant="white" slow />
    </div>
  );
}

/* ── Completion ────────────────────────────────────────────────────────── */

export function Complete({ lesson, result, secs, as: H = "h1" }: { lesson: Lesson; result: LessonResult; secs: number; as?: "h1" | "h2" | "h3" }) {
  const reduce = useReducedMotion();
  const [aura, setAura] = useState(0);
  const [fire, setFire] = useState(0);
  const target = result.aura;
  const badge = result.badges[0];
  const next = result.next;
  useEffect(() => {
    setFire(1);
    if (reduce || target === 0) {
      setAura(target);
      return;
    }
    let n = 0;
    const t = setInterval(() => {
      n += 2;
      setAura(Math.min(target, n));
      if (n >= target) clearInterval(t);
    }, 28);
    return () => clearInterval(t);
  }, [target, reduce]);

  const stat = (label: string, value: string, tone: string, i: number) => (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.12, type: "spring", stiffness: 300, damping: 22 }} className={`flex flex-col items-center gap-1 rounded-[24px] p-4 ${tone}`}>
      <span className="display-tight text-[30px] tabular">{value}</span>
      <span className="text-[13px] font-semibold opacity-80">{label}</span>
    </motion.div>
  );

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <Confetti fire={fire} count={90} />
      <motion.div initial={reduce ? false : { y: 60, scale: 0.6, rotate: -12 }} animate={{ y: 0, scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12 }}>
        <Mascot accent={lesson.accent} mood="grin" size={150} bob />
      </motion.div>
      <div>
        <p className="voice text-[clamp(30px,4vw,44px)] leading-tight text-accent-deep">{PRAISE[lesson.accent][result.stars >= 3 ? 0 : result.stars === 2 ? 1 : 2]}</p>
        <KineticText as={H} trigger="mount" delay={0.35} text="Lesson complete" className="display mt-1 text-[clamp(40px,6vw,72px)]" />
        <p className="mt-2 text-[17px] text-night/75">{lesson.title}</p>
        <p className="mt-2 inline-flex items-center gap-1 text-au-deep" aria-label={`${result.stars} of 3 stars`}>
          {[1, 2, 3].map((n) => (
            <Icon key={n} name="star" size={26} filled={n <= result.stars} className={n <= result.stars ? "" : "text-night/15"} />
          ))}
        </p>
      </div>
      <div className="grid w-full max-w-[520px] grid-cols-3 gap-3" aria-live="polite">
        {stat("Aura earned", `+${aura}`, "bg-aura-tint text-aura-deep", 0)}
        {stat("Correct", `${result.correct}/${result.total}`, "bg-good-tint text-good", 1)}
        {stat("Time", `${Math.max(1, Math.round(secs / 60))} min`, "bg-white", 2)}
      </div>
      {!result.first && <p className="-mt-2 text-[14px] text-mute">Replays earn 5 Aura once a day.</p>}
      {result.streak > 0 && (
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.95 }} className="flex w-full max-w-[520px] items-center gap-4 rounded-[24px] bg-flame-tint p-4 text-left">
          <motion.span animate={reduce ? {} : { scale: [1, 1.25, 1] }} transition={{ delay: 1.1, duration: 0.6 }}>
            <Icon name="flame" size={36} className="text-flame" />
          </motion.span>
          <div>
            <p className="font-semibold text-[#a83f00]">{result.streak}-day streak</p>
            <p className="text-sm text-[#a83f00]/80">{result.streak === 1 ? "Your first flame. Come back tomorrow to keep it lit." : "Another day in the bag. Keep it going tomorrow."}</p>
          </div>
        </motion.div>
      )}
      {badge && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.25 }} className="flex w-full max-w-[520px] items-center gap-4 rounded-[24px] bg-night p-4 text-left text-white">
          <Medal badge={badge} size={56} />
          <div>
            <p className="text-sm text-white/65">Badge unlocked</p>
            <p className="font-semibold">{badge.name}</p>
            <p className="text-sm text-white/65">{badge.how}</p>
          </div>
        </motion.div>
      )}
      {result.learned.length > 0 && (
        <div className="w-full max-w-[520px] text-left">
          <p className="text-sm font-semibold text-mute">In this lesson</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {result.learned.map((w) => (
              <li key={w} className="rounded-full bg-white px-3 py-1.5 text-[14px] font-semibold ring-1 ring-night/[0.08]">
                {w}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-2 flex w-full max-w-[520px] flex-col gap-3 sm:flex-row">
        {next && next.status !== "locked" && (
          <ButtonLink href={`/play/${next.id}`} variant="accent" size="lg" block iconRight="arrowRight">
            Next lesson
          </ButtonLink>
        )}
        <ButtonLink href="/home" variant="light" size="lg" block>
          Back to home
        </ButtonLink>
      </div>
    </div>
  );
}

/* ── Player ────────────────────────────────────────────────────────────── */

type Results = Map<number, boolean>;

export function Player({ data }: { data: LessonData }) {
  const { lesson, unit, steps, cards } = data;
  const accent = lesson.accent;
  const router = useRouter();
  const { learner } = useLearner();
  const speed = learner.prefs.speed ?? 1;
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [checked, setChecked] = useState<null | "right" | "wrong">(null);
  const [ready, setReady] = useState(false);
  const [quit, setQuit] = useState(false);
  const [start] = useState(() => Date.now());
  const [end, setEnd] = useState(0);
  const results = useRef<Results>(new Map());
  const [result, setResult] = useState<LessonResult | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const step = steps[i] as Step | undefined;
  const finished = i >= steps.length;

  useEffect(() => {
    track("lesson_start", { lesson: lesson.id });
  }, [lesson.id]);

  const save = useCallback(async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const seconds = Math.min(3600, Math.round(((end || Date.now()) - start) / 1000));
      const r = await api<LessonResult>(`/api/lessons/${encodeURIComponent(lesson.id)}/complete`, {
        body: { results: [...results.current].map(([s, correct]) => ({ step: s, correct })), seconds },
      });
      setResult(r);
      sfx("done");
      refreshProgress();
    } catch (e) {
      setSaveError(errorText(e));
    } finally {
      setSaving(false);
    }
  }, [end, start, lesson.id]);

  useEffect(() => {
    if (finished && !result && !saving && !saveError) save();
  }, [finished, result, saving, saveError, save]);

  const record = (ok: boolean) => {
    // First try only: going back over a step doesn't change its result.
    if (!results.current.has(i)) results.current.set(i, ok);
  };

  const advance = () => {
    setPick(null);
    setChecked(null);
    setReady(false);
    if (i + 1 >= steps.length) setEnd(Date.now());
    setI((n) => n + 1);
  };
  const check = () => {
    if (!step || !isPick(step) || pick === null) return;
    const ok = pick === step.answer;
    sfx(ok ? "right" : "wrong");
    setChecked(ok ? "right" : "wrong");
    record(ok);
  };
  const onMatched = useCallback(
    (misses: number) => {
      if (!results.current.has(i)) results.current.set(i, misses === 0);
      setReady(true);
    },
    [i],
  );

  if (finished)
    return (
      <div data-accent={accent} className="min-h-dvh bg-accent-tint">
        <main id="main" className="shell flex max-w-[720px] flex-col items-center py-10 sm:py-16">
          {result ? (
            <Complete lesson={lesson} result={result} secs={(end - start) / 1000} />
          ) : saveError ? (
            <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
              <Mascot accent={accent} mood="sad" size={120} />
              <h1 className="display-tight text-[clamp(28px,4vw,40px)]">We couldn&apos;t save that lesson</h1>
              <p className="max-w-[40ch] text-night/75">{saveError}</p>
              <Button variant="accent" size="lg" icon="refresh" onClick={save} disabled={saving}>
                Try again
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 py-24 text-center" aria-busy="true">
              <Mascot accent={accent} mood="talk" size={120} bob />
              <p className="text-lg font-semibold">Adding up your Aura…</p>
            </div>
          )}
        </main>
      </div>
    );

  if (!step) return null;
  const graded = isPick(step);
  const praise = PRAISE[accent][i % 4];
  const canCheck = graded ? pick !== null : step.t === "intro" || step.t === "card" || ready;
  const card = step.t === "card" ? cards[step.item] : undefined;

  return (
    <div data-accent={accent} className="flex min-h-dvh flex-col">
      <header className="shell flex max-w-[860px] items-center gap-4 pt-5">
        <IconButton icon="x" label="Leave lesson" onClick={() => setQuit(true)} />
        <ProgressBar value={i / steps.length} label="Lesson progress" height={14} />
        <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-aura-deep tabular">
          <Icon name="aura" size={16} className="text-aura" /> {lesson.aura}
        </span>
      </header>

      <main id="main" className="shell flex max-w-[860px] flex-1 flex-col pt-8 pb-44">
        <AnimatePresence mode="wait">
          <motion.section key={i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ type: "spring", stiffness: 320, damping: 32 }} className="flex flex-col gap-6" aria-labelledby={`step-${i}`}>
            {step.t === "intro" && (
              <div className="flex flex-col items-center gap-6 pt-6 text-center">
                <Mascot accent={accent} mood="talk" size={150} bob />
                <div className="relative max-w-[480px] rounded-[28px] bg-accent-tint px-6 py-5">
                  <p className="text-sm font-semibold text-accent-deep">
                    Unit {unit.n}: {KIND[lesson.kind].label}
                  </p>
                  <h1 id={`step-${i}`} className="display-tight mt-1 text-[clamp(30px,4vw,44px)]">
                    {lesson.title}
                  </h1>
                  <p className="mt-2 text-[16px] text-night/75">
                    {outline(steps)} About {lesson.minutes} minutes.
                  </p>
                </div>
              </div>
            )}

            {step.t === "listen" && (
              <>
                <h1 id={`step-${i}`} className="display-tight text-[clamp(26px,3vw,36px)]">
                  {step.prompt}
                </h1>
                <ListenClip text={step.text} accent={accent} speed={speed} reveal={!!checked} />
                <div className="flex flex-col gap-3" role="group" aria-label="Answers">
                  {step.options.map((o, k) => (
                    <Option key={o} text={o} disabled={!!checked} onClick={() => setPick(k)} state={checked ? (k === step.answer ? "right" : k === pick ? "wrong" : "idle") : pick === k ? "picked" : "idle"} />
                  ))}
                </div>
              </>
            )}

            {step.t === "choice" && (
              <>
                <h1 id={`step-${i}`} className="display-tight text-[clamp(24px,3vw,34px)]">
                  {step.prompt}
                </h1>
                <div className="flex flex-col gap-3" role="group" aria-label="Answers">
                  {step.options.map((o, k) => (
                    <Option key={o} text={o} disabled={!!checked} onClick={() => setPick(k)} state={checked ? (k === step.answer ? "right" : k === pick ? "wrong" : "idle") : pick === k ? "picked" : "idle"} />
                  ))}
                </div>
              </>
            )}

            {step.t === "card" && (
              <>
                <h1 id={`step-${i}`} className="display-tight text-[clamp(26px,3vw,36px)]">
                  {card?.ipa ? "New word" : "New expression"}
                </h1>
                {card ? <Flashcard card={card} accent={accent} speed={speed} /> : <p className="text-mute">This card isn&apos;t available right now. Carry on.</p>}
              </>
            )}

            {step.t === "match" && (
              <>
                <h1 id={`step-${i}`} className="display-tight text-[clamp(26px,3vw,36px)]">
                  Match each one to its meaning
                </h1>
                <Match pairs={step.pairs} onDone={onMatched} />
              </>
            )}

            {step.t === "gap" && (
              <>
                <h1 id={`step-${i}`} className="display-tight text-[clamp(26px,3vw,36px)]">
                  Fill the gap
                </h1>
                <LayoutGroup>
                  <p className="voice text-[clamp(28px,3.6vw,44px)] leading-snug">
                    {step.before}{" "}
                    <span className="inline-flex min-w-[3.5em] justify-center border-b-4 border-accent align-baseline">
                      {pick !== null ? (
                        <motion.span layoutId={`gap-${pick}`} className={`rounded-xl px-2 ${checked === "right" ? "bg-good-tint text-good" : checked === "wrong" ? "bg-bad-tint text-bad" : "bg-accent-tint"}`}>
                          {step.options[pick]}
                        </motion.span>
                      ) : (
                        <span className="opacity-0">____</span>
                      )}
                    </span>{" "}
                    {step.after}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {step.options.map((o, k) =>
                      pick === k ? (
                        <span key={o} className="min-h-13 rounded-full bg-mist" style={{ width: `${o.length * 0.62 + 3}em` }} aria-hidden="true" />
                      ) : (
                        <motion.button key={o} layoutId={`gap-${k}`} type="button" disabled={!!checked} onClick={() => setPick(k)} className="min-h-13 rounded-full bg-white px-6 text-[17px] font-semibold ring-2 ring-inset ring-night/12 hover:ring-night/35 disabled:opacity-50">
                          {o}
                        </motion.button>
                      ),
                    )}
                  </div>
                </LayoutGroup>
              </>
            )}

            {step.t === "speak" && (
              <>
                <h1 id={`step-${i}`} className="display-tight text-[clamp(26px,3vw,36px)]">
                  Say it out loud
                </h1>
                {step.meaning && <p className="-mt-3 text-[16px] text-mute">{step.meaning}</p>}
                <div className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-8">
                  <SpeakPanel
                    text={step.text}
                    accent={accent}
                    itemRef={step.item}
                    onScored={(sc) => {
                      record(sc >= 65);
                      setReady(true);
                    }}
                  />
                </div>
              </>
            )}
          </motion.section>
        </AnimatePresence>
      </main>

      {/* Check bar with feedback */}
      <div className="fixed inset-x-0 bottom-0 z-20">
        <AnimatePresence>
          {checked && graded && (
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 420, damping: 38 }} className={`${checked === "right" ? "bg-good-tint" : "bg-bad-tint"}`} role="status">
              <div className="shell flex max-w-[860px] items-start gap-4 pt-5 pb-2">
                <span className={`inline-flex size-12 shrink-0 items-center justify-center rounded-full text-white ${checked === "right" ? "bg-good" : "bg-bad"}`}>
                  <Icon name={checked === "right" ? "check" : "x"} size={26} />
                </span>
                <div>
                  <p className={`voice text-[26px] leading-tight ${checked === "right" ? "text-good" : "text-bad"}`}>{checked === "right" ? praise : "Not quite."}</p>
                  <p className="mt-1 text-[15px] text-night/80">
                    {checked === "wrong" && (
                      <>
                        Answer: <span className="font-semibold">{step.options[step.answer]}</span>.{" "}
                      </>
                    )}
                    {step.why}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className={`border-t pb-[env(safe-area-inset-bottom)] ${checked === "right" ? "border-transparent bg-good-tint" : checked === "wrong" ? "border-transparent bg-bad-tint" : "border-night/[0.06] bg-paper/95 backdrop-blur"}`}>
          <div className="shell flex max-w-[860px] items-center justify-between gap-4 py-4">
            {step.t === "card" || step.t === "speak" ? (
              <Button variant="ghost" onClick={advance}>
                Skip
              </Button>
            ) : (
              <span />
            )}
            {graded && !checked ? (
              <Button size="lg" variant="accent" disabled={!canCheck} onClick={check} className="min-w-[160px]">
                Check
              </Button>
            ) : (
              <Button
                size="lg"
                variant={checked === "wrong" ? "danger" : "accent"}
                disabled={!canCheck && !checked}
                onClick={advance}
                className="min-w-[160px]"
                style={checked === "right" ? ({ background: "#0B8F5C", color: "#fff", "--ledge": "#06603d" } as React.CSSProperties) : undefined}
              >
                {step.t === "intro" ? "Let's go" : step.t === "card" ? "Got it" : i + 1 >= steps.length ? "Finish" : "Continue"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <Sheet open={quit} onClose={() => setQuit(false)} title="Leave this lesson?" description="This lesson won't be saved. Your streak and Aura so far are safe." accent={accent}>
        <div className="flex flex-col items-center gap-4 pt-2">
          <Mascot accent={accent} mood="sad" size={110} />
          <div className="flex w-full flex-col gap-3">
            <Button variant="accent" size="lg" block onClick={() => setQuit(false)}>
              Keep going
            </Button>
            <Button variant="ghost" size="lg" block onClick={() => router.push(`/lesson/${lesson.id}`)}>
              Leave lesson
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

export function LockedLesson({ lesson, plus }: { lesson: Lesson; plus: boolean }) {
  return (
    <div data-accent={lesson.accent} className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <span className="inline-flex size-20 items-center justify-center rounded-full bg-mist text-mute">
        <Icon name={plus ? "crown" : "lock"} size={36} />
      </span>
      <h1 className="display-tight text-[clamp(30px,4vw,44px)]">{plus ? "This is a Plus lesson" : "Not unlocked yet"}</h1>
      <p className="max-w-[44ch] text-[17px] text-night/75">{plus ? `“${lesson.title}” is a bonus lesson for Plus members.` : `Finish the lessons before “${lesson.title}” to open it.`}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {plus && (
          <ButtonLink href="/subscription" size="lg" icon="crown">
            See Plus
          </ButtonLink>
        )}
        <ButtonLink href={ACCENTS[lesson.accent].href} variant="light" size="lg">
          Back to {ACCENTS[lesson.accent].name}
        </ButtonLink>
      </div>
      <Link href="/home" className="text-[15px] font-semibold underline underline-offset-4">
        Home
      </Link>
    </div>
  );
}
