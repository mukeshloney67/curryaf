"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { toast } from "@/components/toast";
import { ArrowCircle, Check, Chinu, Cross, Flame, Grain, Marquee, Sparkle } from "@/components/ui";
import { DAILY_SET, practiceSet, questionsById } from "@/data/bank";
import { DAILY_QUIZ, type Question } from "@/data/sample";
import { MISTAKES_KEY, useDailyAttempt, useMistakes, type Pick } from "@/lib/progress";
import { readStored, useHydrated } from "@/lib/store";
import { useBookmarks } from "@/lib/user";

const KEYS = ["a", "b", "c", "d"] as const;
const DAILY_TIME = 600; // 10 minutes
const SPEED_TIME = 60;
const WIN_LINES = ["that's a W.", "ate.", "understood the assignment.", "no cap, correct."];
const LOSS_LINES = ["bro thought.", "L. but we learn.", "it's okay bestie.", "plot twist: wrong."];
const CONFETTI_COLORS = ["#D4FF3F", "#FF8AD1", "#2F5BFF", "#FFFFFF", "#B9A6FF", "#0B0B0F"];

type Outcome = "ok" | "bad" | "skip";
type Mode = "daily" | "practice" | "speed" | "mistakes" | "saved";

/** Heading for each way into the quiz, and where "done" goes if there's no page to return to. */
const MODES: Record<Mode, { title: string; sub: string; home: string }> = {
  daily: { title: "daily drop", sub: "friday, 27 november", home: "/dashboard" },
  practice: { title: "practice", sub: "no timer, take it easy", home: "/jk-gk" },
  speed: { title: "speed round", sub: "60 seconds, go", home: "/jk-gk" },
  mistakes: { title: "fix my mistakes", sub: "your Ls, round two", home: "/dashboard" },
  saved: { title: "saved ones", sub: "from your bookmarks", home: "/saved" },
};

type Query = { get(name: string): string | null };

/** The questions for this way into the quiz, with a line explaining anything unexpected. */
function buildSet(mode: Mode, query: Query): { questions: Question[]; note?: string } {
  if (mode === "daily") return { questions: DAILY_SET };
  if (mode === "saved") {
    const saved = questionsById((query.get("ids") ?? "").split(","));
    return saved.length > 0 ? { questions: saved } : { questions: DAILY_QUIZ, note: "Nothing saved to quiz on yet, so here's a warm-up." };
  }
  if (mode === "mistakes") {
    const missed = questionsById(readStored<string[]>(MISTAKES_KEY, [])).reverse().slice(0, 20);
    return missed.length > 0
      ? { questions: missed, note: "Get one right and it leaves your mistakes list." }
      : { questions: DAILY_QUIZ, note: "No mistakes recorded yet, so here's a warm-up. Wrong answers land here." };
  }
  const topic = query.get("topic");
  const subject = query.get("set") === "static" ? "static" : "jk";
  return practiceSet(topic && /revision/i.test(topic) ? null : topic, subject, mode === "speed" ? 60 : 20);
}

function useCountdown(start: number | null, paused: boolean) {
  const [left, setLeft] = useState(start ?? 0);
  useEffect(() => {
    if (start === null || paused) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [start, paused]);
  return left;
}

const LOADING = <div className="min-h-screen bg-orange" />;

export default function QuizView() {
  return (
    <Suspense fallback={LOADING}>
      <QuizRoute />
    </Suspense>
  );
}

function QuizRoute() {
  const query = useSearchParams();
  // Sets like "fix my mistakes" come from saved answers, which only exist in the browser.
  const hydrated = useHydrated();
  // A new key restarts the quiz when the link asks for a different set.
  return hydrated ? <Quiz key={query.toString()} query={query} /> : LOADING;
}

function Quiz({ query }: { query: Query }) {
  const asked = query.get("mode");
  const mode: Mode = asked && Object.hasOwn(MODES, asked) ? (asked as Mode) : "daily";
  const daily = mode === "daily";
  const info = MODES[mode];
  const topic = query.get("topic");

  // Fixed for the whole run: fixing a mistake mustn't reshuffle the set underneath the student.
  const [{ questions, note }] = useState(() => buildSet(mode, query));
  const total = questions.length;
  const limit = daily ? DAILY_TIME : mode === "speed" ? SPEED_TIME : null;

  const { isSaved, setSaved } = useBookmarks();
  const { record } = useMistakes();
  const [, setAttempt] = useDailyAttempt();
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [aura, setAura] = useState(0);
  const [fifty, setFifty] = useState(false);
  const [hint, setHint] = useState(false);
  const [usedFifty, setUsedFifty] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const allDone = idx === total - 1 && picked !== null;
  const timeLeft = useCountdown(limit, allDone);
  const timeUp = limit !== null && timeLeft === 0;
  const over = allDone || timeUp;

  useEffect(() => {
    if (!daily || !over) return;
    setAttempt({ picks: questions.map((_, i) => picks[i] ?? "skip"), seconds: DAILY_TIME - timeLeft, aura });
    // Saved once, at the moment the drop ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  const q = questions[idx];
  const bookmarked = isSaved(q.savedId);
  const revealed = picked !== null;
  const skipped = picked === "skip";
  const won = picked === q.correct;
  const isLast = idx === total - 1;
  const hidden = fifty ? KEYS.filter((k) => k !== q.correct).slice(0, 2) : [];

  const seq: Outcome[] = picks.map((p, i) => (p === "skip" ? "skip" : p === questions[i].correct ? "ok" : "bad"));
  const right = seq.filter((o) => o === "ok").length;
  const current = idx;
  let combo = 0;
  for (let i = seq.length - 1; i >= 0 && seq[i] === "ok"; i--) combo++;

  function toggleSaved() {
    setSaved(q.savedId, !bookmarked);
    if (bookmarked) toast("removed from saved.");
    else toast("saved. it's waiting for you under Saved.", { label: "see saved", href: "/saved" });
  }
  function answer(choice: Pick) {
    if (revealed || timeUp) return;
    setPicked(choice);
    setPicks((p) => [...p, choice]);
    setAura((a) => a + (choice === "skip" ? -5 : choice === q.correct ? 10 : 2));
    if (choice !== "skip") record([[q.savedId, choice !== q.correct]]);
  }
  function next() {
    setIdx((i) => i + 1);
    setPicked(null);
    setFifty(false);
    setHint(false);
  }

  let chinuSays = limit === null ? "take your time. no timer here." : "take your time. or don't. the timer is ticking.";
  if (hint && !revealed) chinuSays = q.hint;
  if (revealed) chinuSays = skipped ? "skipped. smart if you were guessing." : won ? "see? you're literally him. or her. or them." : "happens to the best of us. read the why.";

  if (timeUp && !revealed) chinuSays = "time's up. pencils down, bestie.";

  const locked = revealed || timeUp;
  const powerCls = (used: boolean) =>
    `min-h-[46px] rounded-full border-[3px] border-ink px-[18px] text-[15px] font-extrabold text-ink ${used || locked ? "cursor-default border-dashed opacity-50" : "cursor-pointer bg-white shadow-hard-sm"}`;

  const finishCls = "mt-1.5 flex h-[72px] items-center justify-between rounded-full border-[3px] border-ink bg-lime pr-2.5 pl-[30px] font-display text-2xl font-extrabold text-ink shadow-hard-lg";
  const finish = daily ? (
    <Link href="/results" className={finishCls}>
      see how i did <ArrowCircle size={50} />
    </Link>
  ) : (
    <div className="flex flex-col gap-2.5">
      <p role="status" className="font-display text-2xl font-extrabold">
        {right} of {picks.length} right{timeUp && picks.length < total ? " before the clock ran out" : ""}.
      </p>
      <BackLink href={info.home} className={finishCls}>
        done, take me back <ArrowCircle size={50} icon="right" />
      </BackLink>
    </div>
  );

  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, "0");
  const ring = 113 * (timeLeft / (limit ?? 1));

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden text-ink transition-[background] duration-400" style={{ background: q.bg }}>
      <Grain id="grain-quiz" />

      {/* ── Top bar ── */}
      <div className="page-wrap relative flex w-full flex-col gap-4 pt-[22px]">
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <div className="flex items-center gap-3.5">
            <BackLink href={info.home} aria-label="Quit quiz" className="flex size-[52px] items-center justify-center rounded-full bg-ink text-white">
              <Cross size={22} />
            </BackLink>
            <span className="flex flex-col">
              <span className="font-display text-2xl leading-none font-extrabold tracking-[-0.02em]">{info.title}</span>
              <span className="font-serif text-[21px] leading-[1.1] italic">{topic ?? info.sub}</span>
            </span>
            <span className="flex items-center gap-2 rounded-full bg-ink px-3 py-[7px] text-[13px] font-bold text-white max-sm:hidden">
              <span className="anim-pulse block size-2 rounded-full bg-lime" />[N] people on this q rn
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-serif text-[38px] italic">q</span>
            <span className="font-display text-6xl leading-none font-extrabold tracking-[-0.06em]">{String(current + 1).padStart(2, "0")}</span>
            <span className="font-display text-[22px] font-extrabold">/{total}</span>
          </div>
          <div className="flex items-center gap-2.5">
            {combo >= 2 && (
              <span key={combo} className="anim-pop flex h-12 items-center gap-1 rounded-full border-[3px] border-ink bg-orange px-3.5 font-display text-xl font-extrabold text-ink shadow-hard-sm">
                <Flame size={18} />x{combo} combo
              </span>
            )}
            <span className="flex h-[52px] items-center gap-1.5 rounded-full bg-ink px-4 font-display text-xl font-extrabold text-lime">
              <Sparkle size={16} />+{aura} aura
            </span>
            {limit !== null && <div className="relative size-[60px]">
              <svg width="60" height="60" viewBox="0 0 52 52" role="img" aria-label={`${mm} minutes ${+ss} seconds left`}>
                <circle cx="26" cy="26" r="24" fill="#0B0B0F" />
                <circle cx="26" cy="26" r="18" fill="none" stroke="#3F3F46" strokeWidth={4} />
                <circle cx="26" cy="26" r="18" fill="none" stroke="#D4FF3F" strokeWidth={4} strokeLinecap="round" strokeDasharray={`${ring} 113`} transform="rotate(-90 26 26)" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-white tabular-nums">{mm}:{ss}</span>
            </div>}
          </div>
        </div>
        <div className={`grid ${total > 20 ? "gap-px" : "gap-1.5"}`} style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} aria-hidden="true">
          {Array.from({ length: total }, (_, i) => {
            let bg = "rgba(255,255,255,0.75)";
            if (i < seq.length) bg = seq[i] === "ok" ? "#D4FF3F" : seq[i] === "skip" ? "#FFFFFF" : "#FF8AD1";
            if (i === current) bg = revealed ? (won ? "#D4FF3F" : "#FF8AD1") : "#0B0B0F";
            return <div key={i} className={`h-3.5 rounded-full border-ink ${total > 20 ? "border" : "border-[2.5px]"}`} style={{ background: bg }} />;
          })}
        </div>
      </div>

      {/* ── Question + answers ── */}
      <main className="page-wrap relative flex w-full flex-1 flex-wrap items-start gap-14 pt-[46px] pb-10">
        <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-[26px]">
          <div className="relative mt-3.5">
            <div className="absolute inset-0 rounded-[40px] border-[3px] border-ink bg-ink" style={{ transform: "rotate(5deg) translate(10px, 10px)" }} />
            <div className="absolute inset-0 rounded-[40px] border-[3px] border-ink bg-lime" style={{ transform: "rotate(-3deg) translate(-6px, 6px)" }} />
            <div key={idx} className="anim-in relative flex min-h-[320px] flex-col justify-end rounded-[40px] border-[3px] border-ink bg-white px-10 pt-[60px] pb-11 max-sm:px-6">
              <span className="absolute -top-[18px] left-[26px] -rotate-[4deg] rounded-full border-[3px] border-ink bg-pink px-4 py-[5px] text-sm font-extrabold tracking-[0.08em]">{q.tag}</span>
              <button type="button" aria-label={bookmarked ? "Remove from saved" : "Save question"} aria-pressed={bookmarked} onClick={toggleSaved} className="absolute top-3.5 right-3.5 flex size-12 cursor-pointer items-center justify-center text-ink">
                <svg width="26" height="26" viewBox="0 0 24 24" fill={bookmarked ? "#0B0B0F" : "none"} stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
              </button>
              <h1 className="font-display text-[clamp(38px,4.2vw,60px)] leading-[0.98] font-extrabold tracking-[-0.045em]">{q.text}</h1>
            </div>
            {revealed && (
              <span className={`anim-pop absolute -top-[30px] -right-5 z-[3] whitespace-nowrap rounded-[18px] border-[3px] border-ink px-[18px] py-2.5 font-display text-[30px] font-extrabold tracking-[-0.02em] text-ink shadow-hard max-sm:right-0 ${won ? "bg-lime" : "bg-white"}`}>
                {skipped ? "skipped." : won ? WIN_LINES[idx % 4] : LOSS_LINES[idx % 4]}
              </span>
            )}
          </div>

          <div className="flex items-end gap-2.5">
            <Chinu width={96} fill="#D4FF3F" mood={!revealed ? "small" : won ? "big" : "sad"} className="anim-wiggle shrink-0" />
            <div className="mb-[50px] max-w-[420px] rounded-[22px_22px_22px_4px] border-[3px] border-ink bg-white px-4 py-3 shadow-[4px_4px_0_#0B0B0F]" aria-live="polite">
              <span className="font-display text-lg leading-[1.25] font-bold tracking-[-0.01em]">{chinuSays}</span>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-3.5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Power-ups">
            <button type="button" className={powerCls(usedFifty)} disabled={usedFifty || locked} onClick={() => { setFifty(true); setUsedFifty(true); }}>50/50</button>
            <button type="button" className={powerCls(usedHint)} disabled={usedHint || locked} onClick={() => { setHint(true); setUsedHint(true); }}>ask chinu</button>
            <button type="button" className={powerCls(false)} disabled={locked} onClick={() => answer("skip")}>skip (−5 aura)</button>
          </div>

          {q.opts.map((text, i) => {
            const key = KEYS[i];
            const gone = hidden.includes(key) && !revealed;
            const isRight = revealed && key === q.correct;
            const isWrong = revealed && key === picked && key !== q.correct;
            let look = "bg-white shadow-hard cursor-pointer";
            if (gone) look = "bg-transparent border-dashed opacity-35 line-through cursor-default";
            else if (isRight) look = "bg-lime shadow-[7px_7px_0_#0B0B0F] -rotate-[1.5deg] scale-[1.03]";
            else if (isWrong) look = "anim-shake bg-ink text-pink! shadow-[3px_3px_0_#FFFFFF] line-through";
            else if (revealed) look = "bg-white opacity-45";
            else if (timeUp) look = "bg-white opacity-45 cursor-default";
            return (
              <button
                key={`${idx}-${key}`}
                type="button"
                disabled={gone || locked}
                onClick={() => answer(key)}
                className={`flex min-h-20 w-full items-center gap-4 rounded-full border-[3px] border-ink py-2.5 pr-[22px] pl-3 text-[21px] font-extrabold text-ink transition-[transform,opacity] duration-150 max-sm:text-lg ${look}`}
              >
                <span className="flex size-[50px] shrink-0 items-center justify-center rounded-full bg-ink font-serif text-[30px] font-normal text-lime italic">{key}</span>
                <span className="flex-1 text-left">{text}</span>
                {isRight && <Check size={30} label="Correct" />}
                {isWrong && <Cross size={30} label="Wrong" />}
              </button>
            );
          })}

          {revealed ? (
            <>
              <div className="mt-1.5 flex items-start gap-3.5 rounded-[28px] bg-ink px-[22px] py-[18px] text-white">
                <span className="font-serif text-[30px] leading-none text-lime italic">why</span>
                <p className="text-base leading-[1.55]">{q.why}</p>
              </div>
              {isLast || timeUp ? (
                finish
              ) : (
                <button type="button" onClick={next} className="mt-1.5 flex h-[72px] cursor-pointer items-center justify-between rounded-full bg-ink pr-2.5 pl-[30px] font-display text-2xl font-extrabold text-white shadow-[6px_6px_0_#FFFFFF]">
                  next one, let's go <ArrowCircle size={54} bg="#D4FF3F" color="#0B0B0F" icon="right" />
                </button>
              )}
            </>
          ) : timeUp ? (
            finish
          ) : (
            <p className="mt-2 font-serif text-[30px] leading-[1.1] italic">lock in. no googling, we see you.</p>
          )}
          {note && <p className="text-sm font-bold">{note}</p>}
        </div>
      </main>

      <div className="relative overflow-hidden border-t-[3px] border-ink bg-ink py-3 text-white" aria-hidden="true">
        <Marquee className="font-display text-[22px] font-extrabold [animation-duration:26s]" text="LOCK IN ✦ J&K GK SUPREMACY ✦ NO CAP ✦ YOUR DISTRICT IS WATCHING ✦ STUDY ERA ✦ TOPPER ARC LOADING ✦" />
      </div>

      {revealed && won && (
        <div key={`confetti-${idx}`} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
          {Array.from({ length: 40 }, (_, i) => {
            const w = 8 + (i % 3) * 5;
            return (
              <div
                key={i}
                className="anim-confetti border-2 border-ink"
                style={{
                  left: `${(i * 29) % 100}%`,
                  width: w,
                  height: i % 2 ? w : w * 2,
                  background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  borderRadius: i % 4 === 0 ? "50%" : 3,
                  animationDelay: `${((i % 8) * 0.07).toFixed(2)}s`,
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
