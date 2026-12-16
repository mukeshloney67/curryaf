"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { PlayButton, usePlayback, Waveform } from "@/design/audio";
import { Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Confetti, Sheet } from "@/design/overlay";
import { Button, ButtonLink, IconButton, ProgressBar } from "@/design/ui";
import { CLIPS, EXPRESSIONS, WORDS, type Word } from "@/mock/content";
import { KIND, LEARNER, type Lesson, type Unit, unitsFor } from "@/mock/learning";
import { setProto, toggleSaved, useProto } from "@/prototype/store";
import { SpeakPanel } from "../practice/SpeakPanel";
import { Medal } from "../progress/widgets";
import { BADGES } from "@/mock/learning";
import { KineticText } from "@/design/kinetic";

type Step =
  | { t: "intro" }
  | { t: "listen"; text: string; prompt: string; options: string[]; answer: number; why: string }
  | { t: "card"; word: Word }
  | { t: "match"; pairs: [string, string][] }
  | { t: "gap"; before: string; after: string; options: string[]; answer: number; why: string }
  | { t: "speak"; text: string; meaning: string };

/** A mock lesson built from the accent's sample content. Phase 2 replaces this with real lesson data. */
function buildSteps(accent: AccentId): Step[] {
  const clip = CLIPS.find((c) => c.accent === accent)!;
  const q = clip.questions.find((x) => x.kind === "choice")!;
  const g = clip.questions.find((x) => x.kind === "gap")!;
  const words = WORDS.filter((w) => w.accent === accent);
  const ex = EXPRESSIONS.filter((e) => e.accent === accent);
  const listenLine = clip.lines[Math.min(1, clip.lines.length - 1)].text;
  return [
    { t: "intro" },
    { t: "listen", text: listenLine, prompt: q.kind === "choice" ? q.prompt : "", options: q.kind === "choice" ? q.options : [], answer: q.answer, why: q.why },
    { t: "card", word: words[0] },
    { t: "match", pairs: ex.slice(0, 4).map((e) => [e.text, e.meaning] as [string, string]) },
    { t: "gap", before: g.kind === "gap" ? g.before : "", after: g.kind === "gap" ? g.after : "", options: g.options, answer: g.answer, why: g.why },
    { t: "speak", text: ex[1].text, meaning: ex[1].meaning },
  ];
}

const PRAISE: Record<AccentId, string[]> = {
  uk: ["Brilliant!", "Spot on.", "Lovely stuff.", "Nailed it."],
  us: ["Awesome!", "Nice!", "You got it.", "Crushed it."],
  au: ["Too easy!", "Ripper!", "Good on ya.", "Bang on."],
};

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

function Match({ pairs, onDone }: { pairs: [string, string][]; onDone: () => void }) {
  // A fixed shuffle so no meaning sits next to its expression.
  const right = useMemo(() => {
    const order = pairs.length === 4 ? [2, 0, 3, 1] : pairs.map((_, k) => (k + 1) % pairs.length);
    return order.map((k) => pairs[k][1]);
  }, [pairs]);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [miss, setMiss] = useState<[number, number] | null>(null);
  useEffect(() => {
    if (a === null || b === null) return;
    if (pairs[a][1] === right[b]) {
      setMatched((m) => [...m, a]);
      setA(null);
      setB(null);
    } else {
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
    if (matched.length === pairs.length) onDone();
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

function Flashcard({ word, accent }: { word: Word; accent: AccentId }) {
  const [flip, setFlip] = useState(false);
  const p = usePlayback(1400);
  const s = useProto();
  const saved = s.saved.includes(word.id);
  return (
    <div className="flex flex-col items-center gap-5">
      <button type="button" onClick={() => setFlip((f) => !f)} aria-label={flip ? `Show the word ${word.word}` : `Show what ${word.word} means`} className="relative h-[300px] w-full max-w-[460px] [perspective:1200px]">
        <motion.div className="relative h-full w-full [transform-style:preserve-3d]" animate={{ rotateY: flip ? 180 : 0 }} transition={{ type: "spring", stiffness: 220, damping: 24 }}>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[32px] bg-accent text-on-accent shadow-lift [backface-visibility:hidden]">
            <span className="voice text-[clamp(44px,6vw,64px)] leading-none">{word.word}</span>
            <span className="text-[15px] opacity-80">{word.ipa}</span>
            <span className="mt-6 text-sm font-semibold opacity-80">Tap to flip</span>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[32px] bg-white p-8 text-center shadow-lift ring-2 ring-accent [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <span className="text-2xl font-semibold">{word.meaning}</span>
            <span className="text-[17px] text-night/75">“{word.example}”</span>
            {word.elsewhere && <span className="mt-2 rounded-full bg-accent-tint px-3 py-1 text-sm font-semibold text-accent-deep">{word.elsewhere}</span>}
          </div>
        </motion.div>
      </button>
      <div className="flex items-center gap-3">
        <PlayButton label={`“${word.word}” in ${ACCENTS[accent].long}`} playing={p.playing} onClick={p.toggle} size={52} />
        <Button variant={saved ? "soft" : "light"} icon="bookmark" onClick={() => toggleSaved(word.id)} aria-pressed={saved}>
          {saved ? "Saved" : "Save word"}
        </Button>
      </div>
    </div>
  );
}

/* ── Completion ────────────────────────────────────────────────────────── */

export function Complete({ lesson, unit, correct, total, secs, as: H = "h1" }: { lesson: Lesson; unit: Unit; correct: number; total: number; secs: number; as?: "h1" | "h2" | "h3" }) {
  const reduce = useReducedMotion();
  const s = useProto();
  const [aura, setAura] = useState(0);
  const [fire, setFire] = useState(0);
  const target = lesson.aura + (correct === total ? 10 : 0);
  const streak = s.fresh ? 1 : LEARNER.streak + 1;
  const next = unit.lessons[lesson.index] ?? unitsFor(lesson.accent)[unit.n]?.lessons[0];
  const firstEver = s.fresh;
  const badge = BADGES.find((b) => b.id === (firstEver ? "first-words" : "streak-30"))!;
  useEffect(() => {
    setFire(1);
    if (reduce) {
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
        <p className="voice text-[clamp(30px,4vw,44px)] leading-tight text-accent-deep">{PRAISE[lesson.accent][0]}</p>
        <KineticText as={H} trigger="mount" delay={0.35} text="Lesson complete" className="display mt-1 text-[clamp(40px,6vw,72px)]" />
        <p className="mt-2 text-[17px] text-night/75">{lesson.title}</p>
      </div>
      <div className="grid w-full max-w-[520px] grid-cols-3 gap-3" aria-live="polite">
        {stat("Aura earned", `+${aura}`, "bg-aura-tint text-aura-deep", 0)}
        {stat("Correct", `${correct}/${total}`, "bg-good-tint text-good", 1)}
        {stat("Time", `${Math.max(1, Math.round(secs / 60))} min`, "bg-white", 2)}
      </div>
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.95 }} className="flex w-full max-w-[520px] items-center gap-4 rounded-[24px] bg-flame-tint p-4 text-left">
        <motion.span animate={reduce ? {} : { scale: [1, 1.25, 1] }} transition={{ delay: 1.1, duration: 0.6 }}>
          <Icon name="flame" size={36} className="text-flame" />
        </motion.span>
        <div>
          <p className="font-semibold text-[#a83f00]">{streak}-day streak</p>
          <p className="text-sm text-[#a83f00]/80">{firstEver ? "Your first flame. Come back tomorrow to keep it lit." : "Another day in the bag. Keep it going tomorrow."}</p>
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.25 }} className="flex w-full max-w-[520px] items-center gap-4 rounded-[24px] bg-night p-4 text-left text-white">
        <Medal badge={{ ...badge, got: "Today" }} size={56} />
        <div>
          <p className="text-sm text-white/65">{firstEver ? "Badge unlocked" : "Badge progress"}</p>
          <p className="font-semibold">{firstEver ? badge.name : `${badge.name}: ${(badge.progress?.[0] ?? 0) + 1} of ${badge.progress?.[1] ?? 30} days`}</p>
        </div>
      </motion.div>
      <div className="mt-2 flex w-full max-w-[520px] flex-col gap-3 sm:flex-row">
        {next && (
          <ButtonLink href={`/play/${next.id}`} variant="accent" size="lg" block iconRight="arrowRight">
            Next lesson
          </ButtonLink>
        )}
        <ButtonLink href="/home" variant="light" size="lg" block onClick={() => setProto({ fresh: false })}>
          Back to home
        </ButtonLink>
      </div>
    </div>
  );
}

/* ── Player ────────────────────────────────────────────────────────────── */

export function Player({ lesson, unit }: { lesson: Lesson; unit: Unit }) {
  const accent = lesson.accent;
  const router = useRouter();
  const steps = useMemo(() => buildSteps(accent), [accent]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [checked, setChecked] = useState<null | "right" | "wrong">(null);
  const [ready, setReady] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [quit, setQuit] = useState(false);
  const [start] = useState(() => Date.now());
  const [end, setEnd] = useState(0);
  const play = usePlayback(2200);
  const step = steps[i];
  const finished = i >= steps.length;
  const graded = step && (step.t === "listen" || step.t === "gap");
  const scored = steps.filter((x) => x.t === "listen" || x.t === "gap" || x.t === "match" || x.t === "speak").length;

  const advance = () => {
    setPick(null);
    setChecked(null);
    setReady(false);
    play.reset();
    if (i + 1 >= steps.length) setEnd(Date.now());
    setI((n) => n + 1);
  };
  const check = () => {
    if (!graded || pick === null) return;
    const ok = pick === step.answer;
    setChecked(ok ? "right" : "wrong");
    if (ok) setCorrect((c) => c + 1);
  };

  if (finished)
    return (
      <div data-accent={accent} className="min-h-dvh bg-accent-tint">
        <main id="main" className="shell flex max-w-[720px] flex-col items-center py-10 sm:py-16">
          <Complete lesson={lesson} unit={unit} correct={correct} total={scored} secs={(end - start) / 1000} />
        </main>
      </div>
    );

  const praise = PRAISE[accent][i % 4];
  const canCheck = graded ? pick !== null : step.t === "intro" || step.t === "card" || ready;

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
                    Unit {unit.n} · {KIND[lesson.kind].label}
                  </p>
                  <h1 id={`step-${i}`} className="display-tight mt-1 text-[clamp(30px,4vw,44px)]">
                    {lesson.title}
                  </h1>
                  <p className="mt-2 text-[16px] text-night/75">Listen, learn a word, match some expressions, then say one out loud. About {lesson.minutes} minutes.</p>
                </div>
              </div>
            )}

            {step.t === "listen" && (
              <>
                <h1 id={`step-${i}`} className="display-tight text-[clamp(26px,3vw,36px)]">
                  {step.prompt}
                </h1>
                <div className="flex items-center gap-4 rounded-[28px] bg-accent-tint p-4">
                  <PlayButton label="the clip" playing={play.playing} onClick={play.toggle} size={64} />
                  <div className="min-w-0 flex-1">
                    <Waveform seed={step.text} bars={44} height={48} progress={play.progress} playing={play.playing} onSeek={play.seek} />
                    <p className={`mt-2 text-[15px] font-medium transition-opacity ${checked ? "opacity-100" : "opacity-0"}`} aria-hidden={!checked}>
                      “{step.text}”
                    </p>
                  </div>
                </div>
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
                  New word
                </h1>
                <Flashcard word={step.word} accent={accent} />
              </>
            )}

            {step.t === "match" && (
              <>
                <h1 id={`step-${i}`} className="display-tight text-[clamp(26px,3vw,36px)]">
                  Match each expression to its meaning
                </h1>
                <Match pairs={step.pairs} onDone={() => setReady(true)} />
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
                <p className="-mt-3 text-[16px] text-mute">Means: {step.meaning}</p>
                <div className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-8">
                  <SpeakPanel
                    text={step.text}
                    accent={accent}
                    onScored={(sc) => {
                      if (!ready && sc >= 60) setCorrect((c) => c + 1);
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
                {step.t === "intro" ? "Let's go" : step.t === "card" ? "Got it" : "Continue"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <Sheet open={quit} onClose={() => setQuit(false)} title="Leave this lesson?" description="You'll lose your progress in this lesson. Your streak is safe." accent={accent}>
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
