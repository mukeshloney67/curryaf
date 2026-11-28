"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowCircle, Check, Chinu, Cross, Flame, Grain, Marquee, Sparkle } from "@/components/ui";
import { DAILY_QUIZ } from "@/data/sample";

const KEYS = ["a", "b", "c", "d"] as const;
const TOTAL = 15;
const TIME_LIMIT = 600; // 10 minutes
const WIN_LINES = ["that's a W.", "ate.", "understood the assignment.", "no cap, correct."];
const LOSS_LINES = ["bro thought.", "L. but we learn.", "it's okay bestie.", "plot twist: wrong."];
const CONFETTI_COLORS = ["#D4FF3F", "#FF8AD1", "#2F5BFF", "#FFFFFF", "#B9A6FF", "#0B0B0F"];
// Sample: the student already answered q1–q3 earlier (two right, one wrong).
const PAST: Outcome[] = ["ok", "ok", "bad"];

type Outcome = "ok" | "bad" | "skip";

function useCountdown(start: number) {
  const [left, setLeft] = useState(start);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  return left;
}

export default function QuizView() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [history, setHistory] = useState<Outcome[]>([]);
  const [aura, setAura] = useState(30);
  const [fifty, setFifty] = useState(false);
  const [hint, setHint] = useState(false);
  const [usedFifty, setUsedFifty] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const timeLeft = useCountdown(408);

  const q = DAILY_QUIZ[idx];
  const revealed = picked !== null;
  const skipped = picked === "skip";
  const won = picked === q.correct;
  const isLast = idx === DAILY_QUIZ.length - 1;
  const hidden = fifty ? KEYS.filter((k) => k !== q.correct).slice(0, 2) : [];

  const answered = [...PAST, ...history];
  const current = PAST.length + idx;
  const seq: Outcome[] = revealed ? [...answered, skipped ? "skip" : won ? "ok" : "bad"] : answered;
  let combo = 0;
  for (let i = seq.length - 1; i >= 0 && seq[i] === "ok"; i--) combo++;

  function pick(key: string) {
    if (revealed) return;
    setPicked(key);
    setAura((a) => a + (key === q.correct ? 10 : 2));
  }
  function skip() {
    if (revealed) return;
    setPicked("skip");
    setAura((a) => a - 5);
  }
  function next() {
    setHistory((h) => [...h, skipped ? "skip" : won ? "ok" : "bad"]);
    setIdx((i) => i + 1);
    setPicked(null);
    setFifty(false);
    setHint(false);
  }

  let chinuSays = "take your time. or don't. the timer is ticking.";
  if (hint && !revealed) chinuSays = q.hint;
  if (revealed) chinuSays = skipped ? "skipped. smart if you were guessing." : won ? "see? you're literally him. or her. or them." : "happens to the best of us. read the why.";

  const powerCls = (used: boolean) =>
    `min-h-[46px] rounded-full border-[3px] border-ink px-[18px] text-[15px] font-extrabold text-ink ${used || revealed ? "cursor-default border-dashed opacity-50" : "cursor-pointer bg-white shadow-hard-sm"}`;

  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, "0");
  const ring = 113 * (timeLeft / TIME_LIMIT);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden text-ink transition-[background] duration-400" style={{ background: q.bg }}>
      <Grain id="grain-quiz" />

      {/* ── Top bar ── */}
      <div className="page-wrap relative flex w-full flex-col gap-4 pt-[22px]">
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <div className="flex items-center gap-3.5">
            <Link href="/dashboard" aria-label="Quit quiz" className="flex size-[52px] items-center justify-center rounded-full bg-ink text-white">
              <Cross size={22} />
            </Link>
            <span className="flex flex-col">
              <span className="font-display text-2xl leading-none font-extrabold tracking-[-0.02em]">daily drop</span>
              <span className="font-serif text-[21px] leading-[1.1] italic">friday, 27 november</span>
            </span>
            <span className="flex items-center gap-2 rounded-full bg-ink px-3 py-[7px] text-[13px] font-bold text-white max-sm:hidden">
              <span className="anim-pulse block size-2 rounded-full bg-lime" />[N] people on this q rn
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-serif text-[38px] italic">q</span>
            <span className="font-display text-6xl leading-none font-extrabold tracking-[-0.06em]">{String(current + 1).padStart(2, "0")}</span>
            <span className="font-display text-[22px] font-extrabold">/{TOTAL}</span>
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
            <div className="relative size-[60px]">
              <svg width="60" height="60" viewBox="0 0 52 52" role="img" aria-label={`${mm} minutes ${+ss} seconds left`}>
                <circle cx="26" cy="26" r="24" fill="#0B0B0F" />
                <circle cx="26" cy="26" r="18" fill="none" stroke="#3F3F46" strokeWidth={4} />
                <circle cx="26" cy="26" r="18" fill="none" stroke="#D4FF3F" strokeWidth={4} strokeLinecap="round" strokeDasharray={`${ring} 113`} transform="rotate(-90 26 26)" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-white tabular-nums">{mm}:{ss}</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-15 gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL }, (_, i) => {
            let bg = "rgba(255,255,255,0.75)";
            if (i < answered.length) bg = answered[i] === "ok" ? "#D4FF3F" : answered[i] === "skip" ? "#FFFFFF" : "#FF8AD1";
            if (i === current) bg = revealed ? (won ? "#D4FF3F" : "#FF8AD1") : "#0B0B0F";
            return <div key={i} className="h-3.5 rounded-full border-[2.5px] border-ink" style={{ background: bg }} />;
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
              <button type="button" aria-label="Save question" className="absolute top-3.5 right-3.5 flex size-12 cursor-pointer items-center justify-center text-ink">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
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
            <button type="button" className={powerCls(usedFifty)} onClick={() => { if (!usedFifty && !revealed) { setFifty(true); setUsedFifty(true); } }}>50/50</button>
            <button type="button" className={powerCls(usedHint)} onClick={() => { if (!usedHint && !revealed) { setHint(true); setUsedHint(true); } }}>ask chinu</button>
            <button type="button" className={powerCls(false)} onClick={skip}>skip (−5 aura)</button>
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
            return (
              <button
                key={`${idx}-${key}`}
                type="button"
                disabled={gone}
                onClick={() => pick(key)}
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
              {isLast ? (
                <Link href="/results" className="mt-1.5 flex h-[72px] items-center justify-between rounded-full border-[3px] border-ink bg-lime pr-2.5 pl-[30px] font-display text-2xl font-extrabold text-ink shadow-hard-lg">
                  see how i did <ArrowCircle size={50} />
                </Link>
              ) : (
                <button type="button" onClick={next} className="mt-1.5 flex h-[72px] cursor-pointer items-center justify-between rounded-full bg-ink pr-2.5 pl-[30px] font-display text-2xl font-extrabold text-white shadow-[6px_6px_0_#FFFFFF]">
                  next one, let's go <ArrowCircle size={54} bg="#D4FF3F" color="#0B0B0F" icon="right" />
                </button>
              )}
            </>
          ) : (
            <p className="mt-2 font-serif text-[30px] leading-[1.1] italic">lock in. no googling, we see you.</p>
          )}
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
