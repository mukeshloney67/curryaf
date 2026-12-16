"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { ClipPlayer, LiveWave, PlayButton, Waveform } from "@/design/audio";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Confetti, Sheet, toast } from "@/design/overlay";
import { Button, ButtonLink, ProgressBar, Tag } from "@/design/ui";
import type { Clip, Expression, Word } from "@/content/library";
import { KineticText } from "@/design/kinetic";
import { api, errorText, useApi } from "@/lib/api";
import { refreshProgress, useContent, useLearner } from "@/lib/session";
import { play as sfx } from "@/lib/sfx";
import { useMic, useSpeech } from "@/lib/speech";
import { track } from "@/lib/track";
import type { DailyData, FreeTalkFeedback, TaskResult } from "@/lib/types";
import { WeekDots } from "../progress/widgets";
import { useAppAccent } from "../app/accent";
import { Loadable } from "../app/Loadable";
import { TypeAnswer } from "./SpeakPanel";

type TaskId = "word" | "slang" | "listen" | "speak";
type Task = { id: TaskId; label: string; title: string; detail: string; icon: IconName; accent: AccentId; aura: number };

/** A small stable number from a string, so wrong answers stay put between visits. */
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261);

/** The right answer plus two others from the library, in a stable order. */
function threeWay(right: string, pool: string[], seed: string) {
  const others = [...new Set(pool.filter((x) => x && x !== right))];
  const picks: string[] = [];
  for (let k = 0; picks.length < 2 && k < others.length; k++) picks.push(others[(hash(seed) + k * 7) % others.length]);
  const all = [...new Set([right, ...picks])];
  const at = hash(seed + "@") % all.length;
  const [first] = all.splice(0, 1);
  all.splice(at, 0, first);
  return { options: all, answer: all.indexOf(right) };
}

/* ── Countdown to the next set (midnight IST) ────────────────────────── */

function useUntil(iso: string) {
  const [left, setLeft] = useState<string | null>(null);
  useEffect(() => {
    const calc = () => {
      const mins = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 60000));
      setLeft(`${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`);
    };
    calc();
    const t = setInterval(calc, 30000);
    return () => clearInterval(t);
  }, [iso]);
  return left;
}

/* ── The ticket: four punch holes, one per task ──────────────────────── */

function Ticket({ tasks, done, earned, bonus, resetsAt }: { tasks: Task[]; done: TaskId[]; earned: number; bonus: number; resetsAt: string }) {
  const left = useUntil(resetsAt);
  const TASKS = tasks;
  const BONUS = bonus;
  const reduce = useReducedMotion();
  const all = done.length === TASKS.length;
  return (
    <div className="relative grid grid-cols-1 overflow-hidden rounded-[36px] bg-night text-white sm:grid-cols-[minmax(0,1fr)_220px]">
      <div className="relative p-6 sm:p-8">
        <p className="text-[15px] font-semibold text-white/60">Today&apos;s pass</p>
        <KineticText as="h1" trigger="mount" pace="title" text="Daily challenges" className="display mt-1 text-[clamp(40px,5.6vw,72px)]" />
        <p className="mt-2 max-w-[44ch] text-white/75">Four quick tasks, the same for everyone today. Punch all four for a {BONUS} Aura bonus.</p>
        <ol className="mt-7 flex flex-wrap gap-3 sm:gap-4" aria-label="Today's tasks">
          {TASKS.map((t) => {
            const on = done.includes(t.id);
            const a = t.accent;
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
            <span className="ml-1 text-[18px] text-white/70">Aura</span>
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
                sfx(i === answer ? "right" : "wrong");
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

function WordTask({ word, pool, onDone }: { word: Word; pool: string[]; onDone: () => void }) {
  const q = useMemo(() => threeWay(word.meaning, pool, word.id), [word, pool]);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-4">
        <ClipPlayer text={word.word} accent={word.accent} label={word.word} className="w-[200px]" />
        <div>
          <p className="voice text-[40px] leading-none">{word.word}</p>
          <p className="mt-1 text-mute">{word.ipa}</p>
        </div>
      </div>
      <div>
        <p className="mb-3 font-semibold">What does “{word.word}” mean?</p>
        <Choices options={q.options} answer={q.answer} why={`“${word.example}”${word.elsewhere ? ` ${word.elsewhere}.` : ""}`} onRight={onDone} />
      </div>
    </div>
  );
}

function SlangTask({ phrase, pool, onDone }: { phrase: Expression; pool: string[]; onDone: () => void }) {
  const q = useMemo(() => threeWay(phrase.meaning, pool, phrase.id), [phrase, pool]);
  const friend = { uk: "Ollie", us: "Jordan", au: "Jess" }[phrase.accent];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-on-accent" aria-hidden="true">
          {friend[0]}
        </span>
        <div className="max-w-[340px] rounded-[22px] rounded-bl-md bg-white px-4 py-3 text-[17px] ring-1 ring-night/[0.06]">
          <p className="text-[13px] font-semibold text-mute">{friend}</p>
          {phrase.example}
        </div>
      </div>
      <div>
        <p className="mb-3 font-semibold">What does “{phrase.text}” mean here?</p>
        <Choices options={q.options} answer={q.answer} why={phrase.when} onRight={onDone} />
      </div>
    </div>
  );
}

function ListenTask({ clip, onDone }: { clip: Clip; onDone: () => void }) {
  const p = useSpeech(clip.lines.map((l) => l.text), clip.accent);
  const q = clip.questions.find((x) => x.kind === "choice");
  if (!q || q.kind !== "choice") return null;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex min-w-0 items-center gap-4 overflow-hidden rounded-[22px] bg-white p-3 pr-5 ring-1 ring-night/[0.06]">
        <PlayButton label={clip.title} playing={p.playing} onClick={p.toggle} size={52} />
        <Waveform seed={clip.id} bars={40} height={40} progress={p.progress} playing={p.playing} onSeek={p.seek} />
      </div>
      <div>
        <p className="mb-3 font-semibold">{q.prompt}</p>
        <Choices options={q.options} answer={q.answer} why={q.why} onRight={onDone} />
      </div>
    </div>
  );
}

const SPEAK_SECONDS = 45;

function SpeakTask({ prompt, onDone, accent }: { prompt: string; onDone: () => void; accent: AccentId }) {
  const mic = useMic({ accent, maxMs: SPEAK_SECONDS * 1000, continuous: true });
  const [fb, setFb] = useState<FreeTalkFeedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const left = Math.max(0, Math.ceil(SPEAK_SECONDS - mic.elapsed / 1000));
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const score = async (transcript: string, seconds: number, confidence?: number) => {
    if (transcript.split(/\s+/).filter(Boolean).length < 3) {
      setErr("We only caught a word or two. Try a full sentence or three.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const r = await api<FreeTalkFeedback>("/api/speech/feedback", { body: { accent, prompt, transcript, seconds: Math.max(1, Math.min(300, Math.round(seconds))), confidence } });
      setFb(r);
      doneRef.current();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (mic.state === "done" && mic.transcript && !fb) score(mic.transcript, mic.elapsed / 1000 || 10, mic.confidence);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mic.state, mic.transcript]);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="display-tight text-[clamp(24px,2.6vw,32px)]">{prompt}</p>
        <p className="mt-1 text-night/70">Try to slip in one {ACCENTS[accent].name} expression. Up to {SPEAK_SECONDS} seconds.</p>
      </div>
      <div className="flex flex-col items-center gap-4 rounded-[24px] bg-white p-5 ring-1 ring-night/[0.06]">
        {mic.state === "listening" ? (
          <>
            <p className="display-tight text-[40px] tabular">0:{String(left).padStart(2, "0")}</p>
            <LiveWave levels={mic.levels} height={64} />
            {mic.interim && <p className="text-center text-[15px] text-mute">{mic.interim}</p>}
          </>
        ) : mic.state === "thinking" || busy ? (
          <p className="py-6 text-mute" role="status">
            Listening back…
          </p>
        ) : fb ? (
          <div className="flex w-full flex-col gap-3">
            <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  ["Clarity", fb.clarity],
                  ["Pace", fb.pace],
                  ["Natural phrasing", fb.natural],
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
            <p className="text-[15px]">{fb.summary}</p>
          </div>
        ) : mic.state === "error" ? (
          <p className="text-center text-bad" role="alert">
            {mic.error}
          </p>
        ) : mic.needsTyping && mic.state === "done" ? (
          <div className="flex w-full flex-col items-center gap-3">
            <p className="text-center text-[15px] text-mute">Your browser can&apos;t turn speech into text. Type what you said instead.</p>
            <TypeAnswer placeholder="Type your answer" label="Done" onSubmit={(t) => score(t, Math.max(10, mic.elapsed / 1000))} />
          </div>
        ) : (
          <Mascot size={72} mood="smile" accent={accent} />
        )}
        {err && (
          <p role="alert" className="text-center text-[15px] text-bad">
            {err}
          </p>
        )}
        {!fb && (
          <Button
            variant={mic.state === "listening" ? "danger" : "primary"}
            icon={mic.state === "listening" ? "stop" : "mic"}
            onClick={mic.state === "listening" ? mic.stop : mic.state === "done" || mic.state === "error" ? () => (mic.reset(), setErr(null)) : mic.start}
            disabled={mic.state === "thinking" || busy}
          >
            {mic.state === "listening" ? "Stop" : mic.state === "done" || mic.state === "error" ? "Try again" : "Start talking"}
          </Button>
        )}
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
  const { data, error, mutate } = useApi<DailyData>("/api/daily");
  return (
    <Loadable data={data} error={error} retry={() => mutate()}>
      {(d) => <ChallengesPage d={d} />}
    </Loadable>
  );
}

function ChallengesPage({ d }: { d: DailyData }) {
  const current = useAppAccent();
  const { glance, learner } = useLearner();
  const content = useContent();
  const [done, setDone] = useState<TaskId[]>(d.done as TaskId[]);
  const [earnedNow, setEarnedNow] = useState(0);
  const firstOpen = useMemo(() => {
    const hash = typeof window !== "undefined" ? (window.location.hash.slice(1) as TaskId) : null;
    return hash && ["word", "slang", "listen", "speak"].includes(hash) ? hash : (["word", "slang", "listen", "speak"] as TaskId[]).find((t) => !d.done.includes(t)) ?? null;
  }, [d.done]);
  const [open, setOpen] = useState<TaskId | null>(firstOpen);
  const [celebrate, setCelebrate] = useState(false);
  const [fire, setFire] = useState(0);
  const started = useRef(Date.now());

  const word = d.word as Word | undefined;
  const phrase = d.phrase as Expression | undefined;
  const clip = d.clip as Clip | undefined;
  const TASKS: Task[] = [
    word && { id: "word" as const, label: "Word of the day", title: word.word, detail: "Hear it, then pick the meaning", icon: "cards" as IconName, accent: word.accent, aura: d.aura.word },
    phrase && { id: "slang" as const, label: "Expression of the day", title: phrase.text, detail: "Read a text from a friend", icon: "quote" as IconName, accent: phrase.accent, aura: d.aura.slang },
    clip && { id: "listen" as const, label: "Listening", title: clip.title, detail: clip.setting, icon: "headphones" as IconName, accent: clip.accent, aura: d.aura.listen },
    { id: "speak" as const, label: "Speaking", title: d.prompt, detail: `Talk for up to ${SPEAK_SECONDS} seconds`, icon: "mic" as IconName, accent: current, aura: d.aura.speak },
  ].filter(Boolean) as Task[];
  const earned = TASKS.filter((t) => done.includes(t.id)).reduce((a, t) => a + t.aura, 0) + (done.length >= 4 ? d.bonus : 0);
  const wordPool = useMemo(() => content.words.map((w) => w.meaning), [content.words]);
  const phrasePool = useMemo(() => content.phrases.map((p) => p.meaning), [content.phrases]);

  const complete = async (id: TaskId) => {
    if (done.includes(id)) return;
    try {
      const r = await api<TaskResult>(`/api/daily/${id}`, { body: { seconds: Math.min(900, Math.round((Date.now() - started.current) / 1000)) } });
      started.current = Date.now();
      setDone(r.done as TaskId[]);
      setEarnedNow((n) => n + r.aura);
      if (r.aura) toast(`+${r.aura} Aura`, { icon: "aura", tone: "good" });
      for (const b of r.badges) toast(`Badge unlocked: ${b.name}`, { icon: "star", tone: "good" });
      track("challenge_done", { task: id });
      refreshProgress();
      const nextOpen = TASKS.find((t) => !r.done.includes(t.id))?.id ?? null;
      window.setTimeout(() => setOpen(nextOpen), 700);
      if (r.all) {
        window.setTimeout(() => {
          setCelebrate(true);
          setFire((f) => f + 1);
        }, 900);
      }
    } catch (e) {
      toast(errorText(e));
    }
  };

  const weekMins = glance.week.reduce((a, b) => a + b, 0);
  const weekGoal = learner.dailyMinutes * 7;
  const streak = glance.streak;

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <Link href="/practice" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-mute hover:text-night">
        <Icon name="arrowLeft" size={18} /> Practice
      </Link>
      <Ticket tasks={TASKS} done={done} earned={earned} bonus={d.bonus} resetsAt={d.resetsAt} />

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <ul className="flex flex-col gap-3">
          {TASKS.map((t) => (
            <Row key={t.id} task={t} accent={t.accent} done={done.includes(t.id)} open={open === t.id} onToggle={() => setOpen(open === t.id ? null : t.id)}>
              {t.id === "word" && word && <WordTask word={word} pool={wordPool} onDone={() => complete("word")} />}
              {t.id === "slang" && phrase && <SlangTask phrase={phrase} pool={phrasePool} onDone={() => complete("slang")} />}
              {t.id === "listen" && clip && <ListenTask clip={clip} onDone={() => complete("listen")} />}
              {t.id === "speak" && <SpeakTask prompt={d.prompt} accent={t.accent} onDone={() => complete("speak")} />}
            </Row>
          ))}
        </ul>

        <aside className="flex flex-col gap-4">
          <section className="rounded-[28px] bg-white p-6 ring-1 ring-night/[0.06]" aria-labelledby="streak-h">
            <h2 id="streak-h" className="text-lg font-semibold">
              Streak
            </h2>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="display-tight text-[44px] text-flame tabular">{streak}</span>
              <span className="text-mute">{streak ? (streak === 1 ? "day" : "days in a row") : "Finish one task to start a streak"}</span>
            </p>
            <WeekDots week={glance.week} today={glance.weekday} goal={learner.dailyMinutes} />
          </section>
          <section className="rounded-[28px] bg-aura-tint p-6" aria-labelledby="quest-h">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-aura text-white">
                <Icon name="target" size={22} />
              </span>
              <div>
                <h2 id="quest-h" className="font-semibold text-aura-deep">
                  This week
                </h2>
                <p className="text-[14px] text-aura-deep/75">Your goal is {learner.dailyMinutes} minutes a day. The week ends Sunday.</p>
              </div>
            </div>
            <ProgressBar value={weekGoal ? Math.min(1, weekMins / weekGoal) : 0} className="mt-4" color="bg-aura" track="bg-white" label="Minutes this week" />
            <p className="mt-2 text-[14px] font-semibold text-aura-deep tabular">
              {weekMins} of {weekGoal} minutes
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
          <p className="max-w-[34ch] text-night/75">All four challenges done. Today counts towards your streak and the bonus is yours.</p>
          <div className="grid w-full grid-cols-2 gap-3">
            <div className="rounded-2xl bg-aura-tint p-4">
              <p className="display-tight text-[32px] text-aura-deep tabular">+{earnedNow || earned}</p>
              <p className="text-sm font-semibold text-aura-deep/80">Aura today</p>
            </div>
            <div className="rounded-2xl bg-flame-tint p-4">
              <p className="display-tight text-[32px] text-flame tabular">{Math.max(1, streak)}</p>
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
