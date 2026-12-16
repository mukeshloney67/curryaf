"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { ClipPlayer, LiveWave, PlayButton, Waveform, usePlayback, useRecorder } from "@/design/audio";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Confetti, Sheet } from "@/design/overlay";
import { Button, ButtonLink, DemoTag, ProgressBar, Tag } from "@/design/ui";
import { CLIPS } from "@/mock/content";
import { LEARNER } from "@/mock/learning";
import { setProto, useProto } from "@/prototype/store";
import { WeekDots } from "../progress/widgets";
import { useAppAccent } from "../app/accent";
import { KineticText } from "@/design/kinetic";

type TaskId = "word" | "slang" | "listen" | "speak";
/** `accent: null` follows the learner's current accent. */
type Task = { id: TaskId; label: string; title: string; detail: string; icon: IconName; accent: AccentId | null; aura: number };

const CLIP = CLIPS.find((c) => c.id === "us-gate")!;
const BONUS = 60;

const TASKS: Task[] = [
  { id: "word", label: "Word of the day", title: "fortnight", detail: "Say it, then pick the meaning", icon: "cards", accent: "uk", aura: 15 },
  { id: "slang", label: "Slang of the day", title: "Keen?", detail: "Read a text from a mate", icon: "quote", accent: "au", aura: 15 },
  { id: "listen", label: "Listening", title: CLIP.title, detail: CLIP.setting, icon: "headphones", accent: "us", aura: 20 },
  { id: "speak", label: "Speaking", title: "Your perfect weekend", detail: "Talk for up to 45 seconds", icon: "mic", accent: null, aura: 25 },
];

const DEFAULT_DONE: TaskId[] = ["word", "slang"];

/* ── Countdown to midnight, client only ──────────────────────────────── */

function useUntilMidnight() {
  const [left, setLeft] = useState<string | null>(null);
  useEffect(() => {
    const calc = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      const mins = Math.max(0, Math.round((end.getTime() - now.getTime()) / 60000));
      setLeft(`${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`);
    };
    calc();
    const t = setInterval(calc, 30000);
    return () => clearInterval(t);
  }, []);
  return left;
}

/* ── The ticket: four punch holes, one per task ──────────────────────── */

function Ticket({ done, accentOf, earned }: { done: TaskId[]; accentOf: (t: Task) => AccentId; earned: number }) {
  const left = useUntilMidnight();
  const reduce = useReducedMotion();
  const all = done.length === TASKS.length;
  return (
    <div className="relative grid grid-cols-1 overflow-hidden rounded-[36px] bg-night text-white sm:grid-cols-[minmax(0,1fr)_220px]">
      <div className="relative p-6 sm:p-8">
        <p className="text-[15px] font-semibold text-white/60">Today&apos;s pass</p>
        <KineticText as="h1" trigger="mount" pace="title" text="Daily challenges" className="display mt-1 text-[clamp(40px,5.6vw,72px)]" />
        <p className="mt-2 max-w-[44ch] text-white/75">Four quick tasks from all three accents. Punch all four for a {BONUS} aura bonus.</p>
        <ol className="mt-7 flex flex-wrap gap-3 sm:gap-4" aria-label="Today's tasks">
          {TASKS.map((t) => {
            const on = done.includes(t.id);
            const a = accentOf(t);
            return (
              <li key={t.id} data-accent={a} className="flex flex-col items-center gap-2">
                <span className="relative inline-flex size-16 items-center justify-center rounded-full border-2 border-dashed border-white/30 sm:size-[72px]">
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.span
                        key="punch"
                        className="absolute inset-[-2px] inline-flex items-center justify-center rounded-full bg-accent text-on-accent"
                        initial={reduce ? { opacity: 0 } : { scale: 0.2, rotate: -40, opacity: 0 }}
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 420, damping: 16 }}
                      >
                        <Icon name="check" size={28} stroke={3} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {!on && <Icon name={t.icon} size={24} className="text-white/60" />}
                </span>
                <span className={`text-[13px] font-semibold ${on ? "text-white" : "text-white/55"}`}>
                  {t.label.split(" ")[0]}
                  <span className="sr-only">{on ? ", done" : ", to do"}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      {/* Perforation */}
      <div aria-hidden="true" className="pointer-events-none absolute top-0 bottom-0 right-[220px] hidden w-0 border-l-2 border-dashed border-white/20 sm:block">
        <span className="absolute -top-4 -left-4 size-8 rounded-full bg-paper" />
        <span className="absolute -bottom-4 -left-4 size-8 rounded-full bg-paper" />
      </div>
      <div aria-hidden="true" className="pointer-events-none relative mx-6 h-0 border-t-2 border-dashed border-white/20 sm:hidden">
        <span className="absolute -top-4 -left-10 size-8 rounded-full bg-paper" />
        <span className="absolute -top-4 -right-10 size-8 rounded-full bg-paper" />
      </div>
      <div className="flex flex-row items-center justify-between gap-4 p-6 sm:flex-col sm:items-start sm:justify-center sm:p-7">
        <div>
          <p className="text-[13px] font-semibold text-white/60">Earned today</p>
          <p className="display-tight mt-1 text-[40px] text-au tabular">
            +{earned}
            <span className="ml-1 text-[18px] text-white/70">aura</span>
          </p>
        </div>
        <div className="text-right sm:text-left">
          <p className="text-[13px] font-semibold text-white/60">{all ? "All done. Bonus claimed" : "New set in"}</p>
          <p className="mt-1 inline-flex items-center gap-1.5 font-semibold tabular">
            <Icon name="clock" size={16} className="text-white/60" />
            {all ? `+${BONUS} bonus` : (left ?? "at midnight")}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ── Answer options ──────────────────────────────────────────────────── */

function Choices({ options, answer, why, onRight }: { options: string[]; answer: number; why: string; onRight: () => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const right = pick === answer;
  return (
    <div>
      <div role="radiogroup" className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {options.map((o, i) => {
          const chosen = pick === i;
          const state = chosen ? (i === answer ? "right" : "wrong") : "idle";
          return (
            <motion.button
              key={o}
              type="button"
              role="radio"
              aria-checked={chosen}
              disabled={right}
              onClick={() => {
                setPick(i);
                if (i === answer) window.setTimeout(onRight, 900);
              }}
              animate={state === "wrong" ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
              transition={{ duration: 0.35 }}
              className={`min-h-14 rounded-2xl px-4 py-3 text-left text-[16px] font-semibold ring-2 transition ${
                state === "right" ? "bg-good-tint text-good ring-good" : state === "wrong" ? "bg-bad-tint text-bad ring-bad" : "bg-white ring-night/10 hover:ring-night/30"
              }`}
            >
              {o}
            </motion.button>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-3 min-h-6 text-[15px]">
        {pick !== null && (right ? <span className="font-semibold text-good">Nice. {why}</span> : <span className="text-bad">Not that one. Try again.</span>)}
      </p>
    </div>
  );
}

/* ── Task bodies ─────────────────────────────────────────────────────── */

function WordTask({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <ClipPlayer text="fortnight" label="fortnight" ms={1200} className="w-[200px]" />
        <div>
          <p className="voice text-[40px] leading-none">fortnight</p>
          <p className="mt-1 text-mute">/ˈfɔːtnaɪt/</p>
        </div>
      </div>
      <div>
        <p className="mb-3 font-semibold">What&apos;s a fortnight?</p>
        <Choices options={["Two weeks", "Fourteen hours", "A long weekend"]} answer={0} why="Used in the UK and Australia. Americans say 'two weeks'." onRight={onDone} />
      </div>
    </div>
  );
}

function SlangTask({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-au text-night text-sm font-bold" aria-hidden="true">
          J
        </span>
        <div className="max-w-[300px] rounded-[22px] rounded-bl-md bg-white px-4 py-3 text-[17px] ring-1 ring-night/[0.06]">
          <p className="text-[13px] font-semibold text-mute">Jess</p>
          Beach tomorrow arvo, keen? 🏄
        </div>
      </div>
      <div>
        <p className="mb-3 font-semibold">What is Jess asking?</p>
        <Choices options={["If you're free to talk", "If you want to come", "If you like surfing"]} answer={1} why="'Keen?' means 'are you up for it?'" onRight={onDone} />
      </div>
    </div>
  );
}

function ListenTask({ onDone }: { onDone: () => void }) {
  const p = usePlayback(CLIP.ms);
  const q = CLIP.questions[0];
  if (q.kind !== "choice") return null;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex min-w-0 items-center gap-4 overflow-hidden rounded-[22px] bg-white p-3 pr-5 ring-1 ring-night/[0.06]">
        <PlayButton label={CLIP.title} playing={p.playing} onClick={p.toggle} size={52} />
        <Waveform seed={CLIP.id} bars={40} height={40} progress={p.progress} playing={p.playing} onSeek={p.seek} />
        <span className="hidden text-sm font-semibold text-mute tabular sm:block">0:{String(Math.round(CLIP.ms / 1000)).padStart(2, "0")}</span>
      </div>
      <div>
        <p className="mb-3 font-semibold">{q.prompt}</p>
        <Choices options={q.options} answer={q.answer} why={q.why} onRight={onDone} />
      </div>
    </div>
  );
}

function SpeakTask({ onDone, accent }: { onDone: () => void; accent: AccentId }) {
  const rec = useRecorder({ maxMs: 6000, thinkMs: 1400 });
  const [left, setLeft] = useState(45);
  useEffect(() => {
    if (rec.state !== "listening") return;
    setLeft(45);
    const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000 / 7.5);
    return () => clearInterval(t);
  }, [rec.state]);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    if (rec.state === "done") doneRef.current();
  }, [rec.state]);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="display-tight text-[clamp(24px,2.6vw,32px)]">Describe your perfect weekend in three sentences.</p>
        <p className="mt-1 text-night/70">Try to slip in one {ACCENTS[accent].name} expression.</p>
      </div>
      <div className="flex flex-col items-center gap-4 rounded-[24px] bg-white p-5 ring-1 ring-night/[0.06]">
        {rec.state === "listening" ? (
          <>
            <p className="display-tight text-[40px] tabular">0:{String(left).padStart(2, "0")}</p>
            <LiveWave levels={rec.levels} height={64} />
          </>
        ) : rec.state === "thinking" ? (
          <p className="py-6 text-mute">Listening back…</p>
        ) : rec.state === "done" ? (
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
            {(
              [
                ["Clarity", 0.84],
                ["Pace", 0.76],
                ["Natural phrasing", 0.7],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-paper p-3">
                <p className="flex justify-between text-sm font-semibold">
                  {k} <span className="tabular">{Math.round(v * 100)}</span>
                </p>
                <ProgressBar value={v} height={6} className="mt-2" color={v > 0.8 ? "bg-good" : "bg-warn"} label={k} />
              </div>
            ))}
          </div>
        ) : (
          <Mascot size={72} mood="smile" accent={accent} />
        )}
        <Button variant={rec.state === "listening" ? "danger" : "primary"} icon={rec.state === "listening" ? "stop" : "mic"} onClick={rec.state === "done" ? rec.reset : rec.toggle} disabled={rec.state === "thinking"}>
          {rec.state === "listening" ? "Stop" : rec.state === "done" ? "Try again" : "Start talking"}
        </Button>
        <p className="text-[13px] text-mute">Simulated: no microphone is used in this prototype.</p>
      </div>
    </div>
  );
}

/* ── Accordion row ───────────────────────────────────────────────────── */

function Row({ task, accent, done, open, onToggle, children }: { task: Task; accent: AccentId; done: boolean; open: boolean; onToggle: () => void; children: ReactNode }) {
  const id = `task-${task.id}`;
  return (
    <li data-accent={accent} className={`overflow-hidden rounded-[28px] ring-1 transition ${open ? "bg-accent-tint ring-accent/30" : "bg-white ring-night/[0.06]"}`}>
      <h2>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className="flex w-full items-center gap-4 p-4 text-left sm:p-5">
          <span className={`inline-flex size-14 shrink-0 items-center justify-center rounded-[18px] ${done ? "bg-good text-white" : "bg-accent text-on-accent"}`}>
            <Icon name={done ? "check" : task.icon} size={26} stroke={done ? 3 : undefined} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-[14px] font-semibold text-mute">
              {task.label}
              <AccentBadge id={accent} size={18} />
            </span>
            <span className={`block truncate text-[19px] font-semibold ${done ? "text-night/60" : ""}`}>{task.title}</span>
            <span className="block truncate text-[14px] text-mute">{done ? "Done" : task.detail}</span>
          </span>
          <Tag tone={done ? "good" : "aura"} icon="aura">
            +{task.aura}
          </Tag>
          <motion.span animate={{ rotate: open ? 180 : 0 }} className="hidden text-mute sm:block">
            <Icon name="chevronDown" size={20} />
          </motion.span>
        </button>
      </h2>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
            <div className="px-4 pb-5 sm:px-5 sm:pb-6 sm:pl-[92px]">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────── */

export function Challenges() {
  const s = useProto();
  const current = useAppAccent();
  const fresh = s.fresh || s.sim.empty;
  const done: TaskId[] = (s.daily as TaskId[] | null) ?? (fresh ? [] : DEFAULT_DONE);
  const firstOpen = TASKS.find((t) => !done.includes(t.id))?.id ?? null;
  const [open, setOpen] = useState<TaskId | null>(firstOpen);
  const [celebrate, setCelebrate] = useState(false);
  const [fire, setFire] = useState(0);
  const accentOf = (t: Task): AccentId => t.accent ?? current;
  const earned = TASKS.filter((t) => done.includes(t.id)).reduce((a, t) => a + t.aura, 0) + (done.length === TASKS.length ? BONUS : 0);

  const complete = (id: TaskId) => {
    if (done.includes(id)) return;
    const next = [...done, id];
    setProto({ daily: next });
    const nextOpen = TASKS.find((t) => !next.includes(t.id))?.id ?? null;
    window.setTimeout(() => setOpen(nextOpen), 700);
    if (next.length === TASKS.length) {
      window.setTimeout(() => {
        setCelebrate(true);
        setFire((f) => f + 1);
      }, 900);
    }
  };

  const weekMins = LEARNER.week.reduce((a, b) => a + b, 0);
  const streak = fresh ? 0 : LEARNER.streak;

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <Link href="/practice" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-mute hover:text-night">
        <Icon name="arrowLeft" size={18} /> Practice
      </Link>
      <Ticket done={done} accentOf={accentOf} earned={earned} />

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <ul className="flex flex-col gap-3">
          {TASKS.map((t) => (
            <Row key={t.id} task={t} accent={accentOf(t)} done={done.includes(t.id)} open={open === t.id} onToggle={() => setOpen(open === t.id ? null : t.id)}>
              {t.id === "word" && <WordTask onDone={() => complete("word")} />}
              {t.id === "slang" && <SlangTask onDone={() => complete("slang")} />}
              {t.id === "listen" && <ListenTask onDone={() => complete("listen")} />}
              {t.id === "speak" && <SpeakTask accent={accentOf(t)} onDone={() => complete("speak")} />}
            </Row>
          ))}
          {done.length > 0 && (
            <li className="pt-1">
              <button type="button" onClick={() => setProto({ daily: [] })} className="inline-flex min-h-10 items-center gap-1.5 text-[14px] font-semibold text-mute underline decoration-2 underline-offset-4 hover:text-night">
                <Icon name="refresh" size={16} /> Reset today&apos;s pass (prototype)
              </button>
            </li>
          )}
        </ul>

        <aside className="flex flex-col gap-4">
          <section className="rounded-[28px] bg-white p-6 ring-1 ring-night/[0.06]" aria-labelledby="streak-h">
            <div className="flex items-center justify-between">
              <h2 id="streak-h" className="text-lg font-semibold">
                Streak
              </h2>
              {!fresh && <DemoTag />}
            </div>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="display-tight text-[44px] text-flame tabular">{done.length === TASKS.length ? streak + 1 : streak}</span>
              <span className="text-mute">{fresh ? "Finish one task to start a streak" : "days in a row"}</span>
            </p>
            {!fresh && <WeekDots />}
          </section>
          <section className="rounded-[28px] bg-aura-tint p-6" aria-labelledby="quest-h">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-aura text-white">
                <Icon name="target" size={22} />
              </span>
              <div>
                <h2 id="quest-h" className="font-semibold text-aura-deep">
                  This week: talk for an hour
                </h2>
                <p className="text-[14px] text-aura-deep/75">Any accent, any mode. Ends Sunday.</p>
              </div>
            </div>
            <ProgressBar value={fresh ? 0 : weekMins / 60} className="mt-4" color="bg-aura" track="bg-white" label="Weekly quest progress" />
            <p className="mt-2 text-[14px] font-semibold text-aura-deep tabular">
              {fresh ? 0 : weekMins} of 60 minutes · reward: a streak freeze
            </p>
          </section>
          <Link href="/revision" className="group flex items-center gap-4 rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06] transition hover:-translate-y-0.5 hover:shadow-lift">
            <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-mist">
              <Icon name="refresh" size={22} />
            </span>
            <span className="flex-1">
              <span className="block font-semibold">Done here? Revise</span>
              <span className="block text-[14px] text-mute">Words and sounds you found tricky.</span>
            </span>
            <Icon name="arrowRight" size={20} className="transition group-hover:translate-x-1" />
          </Link>
        </aside>
      </div>

      <Confetti fire={fire} count={90} />
      <Sheet open={celebrate} onClose={() => setCelebrate(false)} title="All four done" hideTitle accent={current}>
        <div className="flex flex-col items-center gap-4 text-center">
          <motion.div initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
            <Mascot size={120} mood="grin" accent={current} />
          </motion.div>
          <p className="display text-[44px]">Pass punched</p>
          <p className="max-w-[34ch] text-night/75">All four challenges done. Your streak is safe for today and the bonus is yours.</p>
          <div className="grid w-full grid-cols-2 gap-3">
            <div className="rounded-2xl bg-aura-tint p-4">
              <p className="display-tight text-[32px] text-aura-deep tabular">+{earned}</p>
              <p className="text-sm font-semibold text-aura-deep/80">aura today</p>
            </div>
            <div className="rounded-2xl bg-flame-tint p-4">
              <p className="display-tight text-[32px] text-flame tabular">{streak + 1}</p>
              <p className="text-sm font-semibold text-[#a83f00]">day streak</p>
            </div>
          </div>
          <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row">
            <ButtonLink href="/home" variant="soft" block onClick={() => setCelebrate(false)}>
              Back to home
            </ButtonLink>
            <ButtonLink href="/practice" variant="primary" block onClick={() => setCelebrate(false)}>
              Keep practising
            </ButtonLink>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
