"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AppNav, SiteFooter } from "@/components/site";
import { ArrowCircle, Chinu, Logo } from "@/components/ui";
import {
  NEGATIVE, SAMPLE_RECENT, WEAK_SPOTS,
  builderHref, configFromQuery, cookMock, heatLabel, minutesFor, playHref,
  type CookedMock, type Key, type MockConfig, type RecentMock,
} from "@/data/weakspot";
import { bestNote } from "@/data/notes-index";
import { useMistakes } from "@/lib/progress";
import { WithQuery } from "@/lib/query";
import { useStored } from "@/lib/store";
import { useBookmarks } from "@/lib/user";

type Phase = "cook" | "ready" | "test" | "report";
type Result = { answers: Record<number, Key>; usedSeconds: number; timeUp: boolean };

const KEYS: Key[] = ["a", "b", "c", "d"];
/** Repeated questions get a "-r1" suffix; saves and mistakes belong to the original. */
const bankId = (id: string) => id.replace(/-r\d+$/, "");
const two = (n: number) => String(n).padStart(2, "0");
const clock = (s: number) => `${two(Math.floor(s / 60))}:${two(s % 60)}`;

export default function PlayView() {
  return (
    <WithQuery>
      {(q) => {
        const cfg = configFromQuery(q);
        // A new config (run it back, turn up the heat) starts a fresh mock.
        return <Play key={JSON.stringify(cfg)} cfg={cfg} />;
      }}
    </WithQuery>
  );
}

function Play({ cfg }: { cfg: MockConfig }) {
  const [phase, setPhase] = useState<Phase>("cook");
  const [mock, setMock] = useState<CookedMock | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  if (!cfg.topic.trim()) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#07070A] px-4 text-center text-white">
        <Chinu width={110} fill="#FF6A2B" outline="#FFFFFF" mood="confused" decorative />
        <h1 className="font-display text-[clamp(48px,7vw,96px)] leading-[0.9] font-extrabold tracking-[-0.06em]">no topic, no mock.</h1>
        <p className="max-w-[420px] text-lg text-zinc-300">Tell us where it hurts first, then we&apos;ll cook.</p>
        <Link href="/weak-spot" className="flex min-h-14 items-center gap-3 rounded-full bg-lime pr-2 pl-6 font-display text-xl font-extrabold text-ink">
          pick a topic <ArrowCircle size={42} bg="#0B0B0F" color="#D4FF3F" icon="right" />
        </Link>
      </div>
    );
  }

  if (phase === "cook" || phase === "ready" || !mock) {
    return <Kitchen cfg={cfg} mock={mock} onCooked={setMock} ready={phase === "ready"} onReady={() => setPhase("ready")} onStart={() => setPhase("test")} />;
  }
  if (phase === "test" || !result) {
    return <Test cfg={cfg} mock={mock} onDone={(r) => { setResult(r); setPhase("report"); }} />;
  }
  return <Report cfg={cfg} mock={mock} result={result} />;
}

/* ── Cooking + ready ──────────────────────────────────────────────── */

function Kitchen({ cfg, mock, onCooked, ready, onReady, onStart }: {
  cfg: MockConfig;
  mock: CookedMock | null;
  onCooked: (m: CookedMock) => void;
  ready: boolean;
  onReady: () => void;
  onStart: () => void;
}) {
  const [p, setP] = useState(ready ? 100 : 0);
  const mins = minutesFor(cfg.n);

  useEffect(() => {
    let live = true;
    cookMock(cfg).then((m) => live && onCooked(m));
    return () => {
      live = false;
    };
    // Cook once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ready) return;
    const t = setInterval(() => setP((x) => Math.min(100, x + 2)), 70);
    return () => clearInterval(t);
  }, [ready]);

  useEffect(() => {
    if (!ready && p >= 100 && mock) onReady();
  }, [p, mock, ready, onReady]);

  const written = Math.max(0, Math.min(cfg.n, Math.round(((p - 30) / 50) * cfg.n)));
  const steps: [from: number, to: number, label: string, note: string][] = [
    [0, 15, "reading your weak spot", "got it"],
    [15, 30, "pulling JKSSB-style patterns", "on it"],
    [30, 80, `writing ${cfg.n} fresh questions`, `${written}/${cfg.n}`],
    [80, 95, "fact-checking every answer", "no cap"],
    [95, 100, `setting the clock to ${mins}:00`, "done"],
  ];
  const dash = 754 - (754 * p) / 100;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#07070A] text-white">
      <span aria-hidden="true" className="pointer-events-none absolute bottom-[-60px] left-[-2%] font-display text-[clamp(180px,24vw,380px)] leading-[0.8] font-extrabold tracking-[-0.08em] whitespace-nowrap text-transparent [-webkit-text-stroke:2px_#1F1F26]">
        {ready ? "SERVED" : "COOKING"}
      </span>

      <nav aria-label="Mock" className="page-wrap relative flex w-full items-center justify-between gap-4 py-[18px]">
        <Logo size={24} />
        <Link href={builderHref(cfg)} className="flex min-h-11 items-center rounded-full border-2 border-zinc-700 px-[18px] text-sm font-extrabold text-zinc-300 hover:border-white">
          ✕ {ready ? "back" : "cancel"}
        </Link>
      </nav>

      <main className="page-wrap relative flex w-full flex-1 flex-wrap items-center gap-12 pt-6 pb-20">
        <div className="flex flex-[1_1_380px] justify-center">
          <div className="relative size-[min(340px,80vw)]">
            <svg viewBox="0 0 280 280" aria-hidden="true" className="absolute inset-0 size-full">
              <circle cx="140" cy="140" r="120" fill="none" stroke="#1F1F26" strokeWidth="18" />
              <circle cx="140" cy="140" r="120" fill="none" stroke="#D4FF3F" strokeWidth="18" strokeLinecap="round" strokeDasharray="754" strokeDashoffset={dash} transform="rotate(-90 140 140)" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1" role="progressbar" aria-label="Cooking your mock" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>
              <Chinu width={96} fill={ready ? "#D4FF3F" : "#FF6A2B"} outline="#FFFFFF" mood={ready ? "big" : "small"} decorative className="anim-float" />
              <span className="font-display text-[54px] leading-none font-extrabold tracking-[-0.05em] tabular-nums">{p}%</span>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          {!ready ? (
            <>
              <h1 className="flex flex-col">
                <span className="font-serif text-[clamp(44px,4.6vw,68px)] leading-[0.95] font-normal text-orange italic">cooking</span>
                <span className="font-display text-[clamp(64px,8vw,124px)] leading-[0.82] font-extrabold tracking-[-0.07em]">
                  your mock<span className="anim-blink text-lime">_</span>
                </span>
              </h1>
              <span className="-rotate-[1.5deg] self-start rounded-2xl bg-lime px-4 py-2.5 font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink">&ldquo;{cfg.topic}&rdquo;</span>
              <ol className="flex max-w-[620px] flex-col gap-2.5">
                {steps.map(([from, to, label, note]) => {
                  const st = p >= to ? "done" : p >= from ? "now" : "todo";
                  return (
                    <li key={label} className={`flex min-h-[52px] items-center gap-3.5 rounded-[18px] py-1.5 pr-4 pl-2 text-[17px] font-bold ${st === "now" ? "bg-white text-ink" : st === "done" ? "bg-[#15151B]" : "border-2 border-dashed border-zinc-800 text-zinc-500"}`}>
                      <span className={`flex size-9 flex-none items-center justify-center rounded-full font-extrabold ${st === "done" ? "bg-lime text-ink" : st === "now" ? "bg-orange text-ink" : "border-2 border-zinc-700"}`} aria-hidden="true">
                        {st === "done" ? "✓" : st === "now" ? "…" : ""}
                      </span>
                      <span className="flex-1">{label}<span className="sr-only">{st === "done" ? ", done" : st === "now" ? ", in progress" : ""}</span></span>
                      {st !== "todo" && <span className="text-[13px] font-extrabold tracking-[0.08em] opacity-85">{note}</span>}
                    </li>
                  );
                })}
              </ol>
              <div className="flex max-w-[620px] flex-col gap-1 rounded-[22px] border-[2.5px] border-dashed border-zinc-700 px-[18px] py-4">
                <span className="text-xs font-extrabold tracking-[0.14em] text-pink">WHILE YOU WAIT</span>
                <span className="text-[17px] leading-normal font-semibold text-zinc-200">Gulab Singh was made Raja of Jammu by Maharaja Ranjit Singh in 1822, 24 years before the Treaty of Amritsar.</span>
              </div>
            </>
          ) : (
            <div className="anim-in flex flex-col gap-[22px]">
              <h1 className="flex flex-col">
                <span className="font-serif text-[clamp(44px,4.6vw,68px)] leading-[0.95] font-normal text-lime italic">it&rsquo;s served.</span>
                <span className="font-display text-[clamp(64px,8vw,124px)] leading-[0.82] font-extrabold tracking-[-0.07em]">{cfg.n} fresh Qs</span>
              </h1>
              <div className="flex flex-wrap gap-2 text-[15px] font-extrabold text-ink">
                <span className="rounded-full bg-lime px-3.5 py-2">{cfg.topic}</span>
                <span className="rounded-full bg-white px-3.5 py-2">{mins}:00 on the clock</span>
                <span className="rounded-full bg-orange px-3.5 py-2">{heatLabel(cfg.heat)}</span>
                <span className="rounded-full bg-lilac px-3.5 py-2">{cfg.neg ? "−0.25 per wrong" : "no negative marking"}</span>
              </div>
              <ul className="flex max-w-[620px] flex-col gap-2.5 text-[17px] font-semibold text-zinc-200">
                <li className="flex gap-3"><span className="font-extrabold text-lime">01</span>The clock starts when you hit start. It doesn&rsquo;t pause, not even for chai.</li>
                <li className="flex gap-3"><span className="font-extrabold text-lime">02</span>When it hits zero, your answers get submitted as they are.</li>
                <li className="flex gap-3"><span className="font-extrabold text-lime">03</span>{cfg.reveal === "end" ? "Answers and the why behind each one show up at the end." : "Learn mode: you see the answer and the why right after each question."}</li>
              </ul>
              {mock?.notice && <p className="max-w-[620px] rounded-2xl border-2 border-dashed border-zinc-600 px-4 py-3 text-sm leading-normal font-semibold text-zinc-300">{mock.notice}</p>}
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" autoFocus onClick={onStart} className="flex min-h-[66px] cursor-pointer items-center gap-3.5 rounded-full bg-lime pr-2 pl-[26px] font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink shadow-[4px_4px_0_#FF8AD1]">
                  start the clock <ArrowCircle size={50} bg="#0B0B0F" color="#D4FF3F" icon="right" />
                </button>
                <Link href={builderHref(cfg)} className="flex min-h-14 items-center rounded-full border-[2.5px] border-white px-[22px] text-base font-extrabold">change something</Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

/* ── Timed test ───────────────────────────────────────────────────── */

function Test({ cfg, mock, onDone }: { cfg: MockConfig; mock: CookedMock; onDone: (r: Result) => void }) {
  const qs = mock.questions;
  const total = minutesFor(cfg.n) * 60;
  const [endsAt] = useState(() => Date.now() + total * 1000);
  const [left, setLeft] = useState(total);
  const [cur, setCur] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Key>>({});
  const [seen, setSeen] = useState<Record<number, boolean>>({ 0: true });
  const [dialog, setDialog] = useState(false);
  const finished = useRef(false);
  const { isSaved, setSaved } = useBookmarks();
  const [reported, setReported] = useStored<string[]>("reported-questions", []);

  const finish = (timeUp: boolean) => {
    if (finished.current) return;
    finished.current = true;
    const usedSeconds = Math.min(total, Math.round(total - (endsAt - Date.now()) / 1000));
    if (!timeUp) onDone({ answers, usedSeconds, timeUp });
  };

  // Count down from a fixed end time, so a sleeping tab still loses the right amount of time.
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))), 250);
    return () => clearInterval(t);
  }, [endsAt]);

  // Once the clock hits zero it stays up, even if the device clock is changed afterwards.
  const [timeUp, setTimeUp] = useState(false);
  useEffect(() => {
    if (left > 0 || timeUp) return;
    setTimeUp(true);
    finish(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, timeUp]);

  useEffect(() => {
    if (timeUp) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [timeUp]);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDialog(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  const q = qs[cur];
  const picked = answers[cur];
  const saveId = bankId(q.id);
  const saved = isSaved(saveId);
  const flagged = reported.includes(saveId);
  const learn = cfg.reveal === "each";
  const locked = learn && !!picked;
  const answeredCount = Object.keys(answers).length;
  const hurry = !timeUp && left < Math.min(120, total * 0.2);
  const go = (i: number) => {
    const t = Math.max(0, Math.min(qs.length - 1, i));
    setCur(t);
    setSeen((s) => ({ ...s, [t]: true }));
  };
  const pick = (k: Key) => {
    if (locked || timeUp) return;
    setAnswers((a) => ({ ...a, [cur]: k }));
  };
  const remaining = Math.max(1, qs.length - answeredCount);
  const cellState = (i: number) => (answers[i] ? "answered" : seen[i] && i !== cur ? "skipped" : "fresh");

  return (
    <div className="relative flex min-h-screen flex-col bg-cream text-ink">
      <header className="bg-ink text-white">
        <div className="page-wrap flex flex-wrap items-center justify-between gap-4 py-3.5">
          <div className="flex min-w-0 items-center gap-4">
            <Logo size={22} />
            <span className="h-[30px] w-[1.5px] bg-zinc-700" aria-hidden="true" />
            <span className="flex min-w-0 flex-col">
              <span className="text-[11px] font-extrabold tracking-[0.14em] text-orange">WEAK SPOT MOCK</span>
              <span className="truncate font-display text-[19px] leading-[1.15] font-extrabold tracking-[-0.02em]">{cfg.topic}</span>
              <span className="text-xs font-semibold text-zinc-400">{qs.length} Qs · {heatLabel(cfg.heat)} · {cfg.neg ? "−0.25 per wrong" : "no negative marking"}</span>
            </span>
          </div>
          <div className="flex items-center gap-3.5">
            <svg width="58" height="58" viewBox="0 0 66 66" aria-hidden="true">
              <circle cx="33" cy="33" r="28" fill="none" stroke="#27272A" strokeWidth="7" />
              <circle cx="33" cy="33" r="28" fill="none" stroke={hurry ? "#FF6A2B" : "#D4FF3F"} strokeWidth="7" strokeLinecap="round" strokeDasharray="176" strokeDashoffset={176 - (176 * left) / total} transform="rotate(-90 33 33)" />
            </svg>
            <span className="flex flex-col">
              <span className="text-[11px] font-extrabold tracking-[0.14em] text-zinc-400">TIME LEFT · OF {clock(total)}</span>
              <span role="timer" aria-label={`${Math.floor(left / 60)} minutes ${left % 60} seconds left`} className={`inline-block font-display text-[34px] leading-none font-extrabold tracking-[-0.02em] tabular-nums ${hurry ? "anim-pulse text-orange" : "text-lime"}`}>
                {clock(left)}
              </span>
            </span>
            <button type="button" onClick={() => setDialog(true)} className="min-h-12 cursor-pointer rounded-full bg-pink px-[22px] font-display text-base font-extrabold text-ink">submit</button>
          </div>
        </div>
        <div className="page-wrap flex gap-1 pb-3.5" aria-hidden="true">
          {qs.map((_, i) => (
            <span key={i} className={`h-2 flex-1 rounded ${answers[i] ? "bg-lime" : i === cur ? "bg-white" : "bg-zinc-800"}`} />
          ))}
        </div>
      </header>

      {hurry && (
        <div role="status" className="border-b-[3px] border-ink bg-orange px-4 py-2.5 text-center font-display text-lg font-extrabold">
          {left < 60 ? "under a minute." : "under 2 minutes."} lock in what you know, skip what you don&rsquo;t.
        </div>
      )}

      <main className="page-wrap flex w-full flex-1 flex-wrap items-start gap-7 pt-[30px] pb-12">
        <section className="flex min-w-0 flex-[999_1_620px] flex-col gap-[18px]">
          <div key={cur} className="anim-in flex flex-col gap-[22px] rounded-[32px] border-[3px] border-ink bg-white p-[clamp(20px,3vw,34px)] shadow-[7px_7px_0_#0B0B0F]">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="flex items-baseline gap-1">
                <span className="font-serif text-[26px] italic">q</span>
                <span className="font-display text-[44px] leading-none font-extrabold tracking-[-0.05em]">{cur + 1}</span>
                <span className="font-display text-lg font-extrabold">/{qs.length}</span>
              </span>
              <span className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border-2 border-ink bg-orange px-3 py-1 text-xs font-extrabold tracking-[0.06em]">{q.tag}</span>
                <button type="button" aria-label={saved ? "Remove from saved" : "Save this question"} aria-pressed={saved} onClick={() => setSaved(saveId, !saved)} className="flex size-11 cursor-pointer items-center justify-center">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill={saved ? "#0B0B0F" : "none"} stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
                </button>
              </span>
            </div>
            <h1 className="font-display text-[clamp(26px,2.8vw,40px)] leading-[1.12] font-extrabold tracking-[-0.03em]">{q.text}</h1>
            <div role="radiogroup" aria-label="Answer options" className="flex flex-col gap-2.5">
              {q.opts.map((text, i) => {
                const k = KEYS[i];
                const on = picked === k;
                const showRight = locked && k === q.correct;
                const showWrong = locked && on && k !== q.correct;
                const look = showRight
                  ? "border-[3px] border-ink bg-lime shadow-hard"
                  : showWrong
                    ? "border-[3px] border-ink bg-orange"
                    : on
                      ? "border-[3px] border-ink bg-lime shadow-hard"
                      : "border-[2.5px] border-zinc-300 bg-white hover:border-ink";
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-disabled={locked || undefined}
                    onClick={() => pick(k)}
                    className={`flex min-h-16 w-full items-center gap-3.5 rounded-[20px] py-2 pr-[18px] pl-2.5 text-left text-lg font-bold ${locked ? "cursor-default" : "cursor-pointer"} ${look}`}
                  >
                    <span className={`flex size-[42px] flex-none items-center justify-center rounded-full font-serif text-2xl italic ${on || showRight ? "bg-ink text-lime" : "border-2 border-ink bg-cream"}`}>{k}</span>
                    <span className={`flex-1 ${showWrong ? "line-through" : ""}`}>{text}</span>
                    {showRight && <span className="text-sm font-extrabold">correct</span>}
                    {showWrong && <span className="text-sm font-extrabold">your pick</span>}
                  </button>
                );
              })}
            </div>
            {locked && (
              <div role="status" className="anim-in flex flex-col gap-1 rounded-[20px] bg-ink px-[18px] py-4 text-white">
                <span className={`font-display text-2xl font-extrabold ${picked === q.correct ? "text-lime" : "text-orange"}`}>{picked === q.correct ? "nailed it." : "not quite."}</span>
                <span className="text-[15px] leading-normal text-zinc-300">{q.why}</span>
              </div>
            )}
            {/* Stays on this screen: leaving mid-test would throw the attempt away. */}
            <button
              type="button"
              aria-pressed={flagged}
              onClick={() => setReported((r) => (flagged ? r.filter((x) => x !== saveId) : [...r, saveId]))}
              className="cursor-pointer self-start py-2.5 text-left text-sm font-bold text-zinc-600 underline underline-offset-[3px]"
            >
              {flagged ? "flagged ✓ saved in this browser until reporting is connected. tap to undo" : "something off with this question? report it"}
            </button>
          </div>

          <div className="flex flex-wrap justify-between gap-2.5">
            <button type="button" onClick={() => go(cur - 1)} disabled={cur === 0} className="min-h-[52px] cursor-pointer rounded-full border-[2.5px] border-ink bg-white px-5 text-[15px] font-extrabold disabled:cursor-not-allowed disabled:opacity-40">← previous</button>
            <div className="flex flex-wrap gap-2.5">
              {!picked && cur < qs.length - 1 && (
                <button type="button" onClick={() => go(cur + 1)} className="min-h-[52px] cursor-pointer rounded-full border-[2.5px] border-ink bg-white px-5 text-[15px] font-extrabold">skip for now</button>
              )}
              {cur < qs.length - 1 ? (
                <button type="button" onClick={() => go(cur + 1)} disabled={!picked} className="flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-full bg-ink pr-2 pl-[22px] font-display text-[17px] font-extrabold text-lime shadow-[3px_3px_0_#FF6A2B] disabled:cursor-not-allowed disabled:opacity-40">
                  {learn ? "next" : "lock it & next"} <ArrowCircle size={38} bg="#D4FF3F" color="#0B0B0F" icon="right" />
                </button>
              ) : (
                <button type="button" onClick={() => setDialog(true)} className="flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-full bg-ink pr-2 pl-[22px] font-display text-[17px] font-extrabold text-lime shadow-[3px_3px_0_#FF6A2B]">
                  that&apos;s the last one <ArrowCircle size={38} bg="#D4FF3F" color="#0B0B0F" icon="right" />
                </button>
              )}
            </div>
          </div>
        </section>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <div className="flex flex-col gap-3.5 rounded-[28px] border-[3px] border-ink bg-white p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em]">your {qs.length}</h2>
              <span className="text-sm font-extrabold" aria-live="polite">{answeredCount} answered</span>
            </div>
            <div role="group" aria-label="Jump to a question" className="grid grid-cols-5 gap-2">
              {qs.map((_, i) => {
                const st = cellState(i);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => go(i)}
                    aria-current={i === cur ? "step" : undefined}
                    aria-label={`Question ${i + 1}, ${st === "fresh" ? "not seen" : st}`}
                    className={`h-11 cursor-pointer rounded-xl border-2 text-sm font-extrabold ${st === "answered" ? "border-ink bg-lime" : st === "skipped" ? "border-ink bg-pink" : "border-zinc-400 bg-white text-zinc-600"} ${i === cur ? "outline-[3px] outline-offset-2 outline-ink" : ""}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-x-3.5 gap-y-2 text-xs font-bold">
              <span className="flex items-center gap-1.5"><span className="size-3.5 rounded border-2 border-ink bg-lime" />answered</span>
              <span className="flex items-center gap-1.5"><span className="size-3.5 rounded border-2 border-ink bg-pink" />skipped</span>
              <span className="flex items-center gap-1.5"><span className="size-3.5 rounded border-2 border-zinc-400 bg-white" />not seen</span>
            </div>
          </div>
          <div className="flex items-center gap-3.5 rounded-[28px] bg-ink px-5 py-[18px] text-white">
            <Chinu width={54} fill="#D4FF3F" outline="#FFFFFF" mood="small" decorative />
            <span className="text-[15px] leading-[1.45] font-semibold">
              Pace check: you have about <strong className="text-lime">{Math.max(1, Math.floor(left / remaining))}s</strong> per question left.
            </span>
          </div>
        </aside>
      </main>

      {dialog && !timeUp && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/70 px-4 pt-[18vh]">
          <div role="dialog" aria-modal="true" aria-labelledby="ws-submit" className="anim-in flex w-full max-w-[520px] flex-col gap-4 rounded-[32px] border-[3px] border-ink bg-white p-[30px] shadow-[8px_8px_0_#FF6A2B]">
            <h2 id="ws-submit" className="font-display text-[42px] leading-[0.95] font-extrabold tracking-[-0.05em]">
              submit with <span className="font-serif font-normal tracking-normal italic">{clock(left)}</span> left?
            </h2>
            <p className="text-base font-semibold">
              {answeredCount} answered · {qs.length - answeredCount} not answered. Unanswered ones score zero{cfg.neg ? ", no minus" : ""}.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" autoFocus onClick={() => setDialog(false)} className="min-h-[54px] cursor-pointer rounded-full border-[2.5px] border-ink bg-white px-[22px] text-base font-extrabold">keep going</button>
              <button type="button" onClick={() => finish(false)} className="min-h-[54px] cursor-pointer rounded-full bg-ink px-6 font-display text-[17px] font-extrabold text-lime">submit &amp; see report</button>
            </div>
          </div>
        </div>
      )}

      {timeUp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink px-4 text-white">
          <div role="alertdialog" aria-modal="true" aria-labelledby="ws-up" aria-describedby="ws-up-desc" className="flex flex-col items-center gap-[18px] text-center">
            <h2 id="ws-up" className="anim-shake font-display text-[clamp(96px,14vw,220px)] leading-[0.8] font-extrabold tracking-[-0.08em] text-orange">time&rsquo;s up.</h2>
            <p id="ws-up-desc" className="font-serif text-[clamp(24px,3vw,34px)] italic">pens down. you answered {answeredCount} of {qs.length}.</p>
            <p className="text-[15px] font-semibold text-zinc-400">Your answers were submitted automatically.</p>
            <button type="button" autoFocus onClick={() => onDone({ answers, usedSeconds: total, timeUp: true })} className="flex min-h-16 cursor-pointer items-center gap-3.5 rounded-full bg-lime pr-2 pl-[26px] font-display text-[21px] font-extrabold text-ink shadow-[4px_4px_0_#FF8AD1]">
              see my report <ArrowCircle size={48} bg="#0B0B0F" color="#D4FF3F" icon="right" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Report ───────────────────────────────────────────────────────── */

type Filter = "all" | "wrong" | "skipped" | "right";

function Report({ cfg, mock, result }: { cfg: MockConfig; mock: CookedMock; result: Result }) {
  const qs = mock.questions;
  const status = (i: number): Exclude<Filter, "all"> => (!result.answers[i] ? "skipped" : result.answers[i] === qs[i].correct ? "right" : "wrong");
  const counts = { right: 0, wrong: 0, skipped: 0 };
  qs.forEach((_, i) => counts[status(i)]++);
  const net = counts.right - (cfg.neg ? counts.wrong * NEGATIVE : 0);
  const pct = Math.round((counts.right / qs.length) * 100);
  const before = WEAK_SPOTS.find((w) => w.label === cfg.topic)?.acc;
  const [filter, setFilter] = useState<Filter>(counts.wrong ? "wrong" : "all");
  const [, setRecent] = useStored<RecentMock[]>("weakspot-recent", SAMPLE_RECENT);
  const saved = useRef(false);
  const { record } = useMistakes();

  useEffect(() => {
    if (saved.current) return;
    saved.current = true;
    record(qs.flatMap((q, i) => (result.answers[i] ? [[bankId(q.id), result.answers[i] !== q.correct] as [string, boolean]] : [])));
    const when = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    setRecent((r) => [{ topic: cfg.topic, n: qs.length, heat: cfg.heat, score: counts.right, when }, ...r].slice(0, 10));
    // The report is written down once, when it first opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg, qs.length, counts.right, setRecent]);

  const parts = new Map<string, { got: number; of: number }>();
  qs.forEach((q, i) => {
    if (q.extra) return; // Filler from nearby topics says nothing about this weak spot.
    const p = parts.get(q.part) ?? { got: 0, of: 0 };
    p.of++;
    if (status(i) === "right") p.got++;
    parts.set(q.part, p);
  });
  const partRows = [...parts.entries()].map(([label, p]) => ({ label, ...p, pct: p.got / p.of })).sort((a, b) => a.pct - b.pct);
  const weakest = partRows[0];
  const verdict = pct >= 80 ? ["topic", "farmed."] : pct >= 60 ? ["glow-up", "loading."] : pct >= 40 ? ["getting", "there."] : ["okay that", "hurt."];
  const nextHeat = cfg.heat === "warm" ? "exam" : cfg.heat === "exam" ? "brutal" : null;
  const note = cfg.subject === "ca" ? null : bestNote(cfg.topic, cfg.subject === "auto" ? undefined : cfg.subject);
  const notesHref = note?.href ?? (cfg.subject === "static" ? "/static-gk" : cfg.subject === "ca" ? "/current-affairs" : "/jk-gk");
  const usedPerQ = Math.round(result.usedSeconds / qs.length);
  const shown = qs.map((q, i) => ({ q, i, st: status(i) })).filter((x) => filter === "all" || x.st === filter);

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <div className="bg-ink">
        <AppNav />
      </div>

      <header className="border-b-[3px] border-ink bg-lime">
        <div className="page-wrap flex flex-wrap items-end justify-between gap-8 pt-9 pb-[52px]">
          <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-3.5">
            <span className="self-start rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-extrabold tracking-[0.1em] break-words text-lime">WEAK SPOT REPORT · {cfg.topic.toUpperCase()}</span>
            <h1 className="flex flex-col">
              <span className="font-serif text-[clamp(44px,5vw,74px)] leading-[0.95] font-normal italic">{verdict[0]}</span>
              <span className="font-display text-[clamp(88px,12.5vw,196px)] leading-[0.8] font-extrabold tracking-[-0.075em]">{verdict[1]}</span>
            </h1>
            <p className="max-w-[540px] text-[19px] leading-normal font-semibold">
              {result.timeUp ? "The clock ran out, so we marked what you had. " : ""}
              {!weakest
                ? `You got ${pct}% on this mixed set.`
                : weakest.pct < 0.5
                  ? `You got ${pct}% on this one. The softest corner is ${weakest.label}: fix that next.`
                  : pct >= 60
                    ? `You got ${pct}% on this one. No piece of it is below half. Turn up the heat.`
                    : `You got ${pct}% on this one. Nothing's broken, it's just not solid yet. Run it back.`}
            </p>
          </div>
          <div className="flex items-end gap-3.5">
            <div className="flex rotate-2 flex-col gap-1 rounded-[32px] bg-ink px-[26px] py-[22px] text-white shadow-[6px_6px_0_#FF6A2B]">
              <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-400">SCORE</span>
              <span className="flex items-baseline gap-1.5">
                <span className="font-display text-[104px] leading-[0.85] font-extrabold tracking-[-0.07em] text-lime">{counts.right}</span>
                <span className="font-display text-4xl font-extrabold">/{qs.length}</span>
              </span>
              <span className="text-sm font-bold text-zinc-300">{cfg.neg ? `${net.toFixed(2).replace(/\.?0+$/, "")} after −0.25 marking` : "no negative marking"}</span>
            </div>
            <Chinu width={100} fill="#FF8AD1" mood={pct >= 60 ? "big" : "sad"} className="anim-wiggle" />
          </div>
        </div>
      </header>

      <section aria-label="Summary" className="page-wrap grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4 pt-10">
        {before !== undefined ? (
          <div className="flex flex-col gap-1 rounded-[28px] border-[3px] border-ink bg-white p-5 shadow-hard-sm">
            <span className="text-xs font-extrabold tracking-[0.12em]">THIS TOPIC, BEFORE → NOW</span>
            <span className="flex flex-wrap items-baseline gap-x-2 font-display font-extrabold tracking-[-0.05em]">
              <span className="text-[34px] text-zinc-500 line-through decoration-[3px]">{before}%</span>
              <span className="text-2xl" aria-label="to">→</span>
              <span className="text-[48px] leading-[1.05]">{pct}%</span>
            </span>
            <span className={`self-start rounded-full border-2 border-ink px-2.5 py-0.5 text-[13px] font-extrabold ${pct >= before ? "bg-lime" : "bg-orange"}`}>
              {pct >= before ? `+${pct - before}` : `−${before - pct}`} points
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-1 rounded-[28px] border-[3px] border-ink bg-white p-5 shadow-hard-sm">
            <span className="text-xs font-extrabold tracking-[0.12em]">ACCURACY</span>
            <span className="font-display text-[56px] leading-[1.05] font-extrabold tracking-[-0.05em]">{pct}%</span>
            <span className="text-sm font-bold">first run on this topic. now we have a baseline.</span>
          </div>
        )}
        <div className="flex -rotate-[0.8deg] flex-col gap-1 rounded-[28px] border-[3px] border-ink bg-white p-5">
          <span className="text-xs font-extrabold tracking-[0.12em]">TIME USED</span>
          <span className="font-display text-[56px] leading-[1.05] font-extrabold tracking-[-0.05em]">{clock(result.usedSeconds)}</span>
          <span className="text-sm font-bold">of {minutesFor(qs.length)}:00 · about {usedPerQ}s per question</span>
        </div>
        <div className="flex flex-col gap-2.5 rounded-[28px] border-[3px] border-ink bg-white p-5">
          <span className="text-xs font-extrabold tracking-[0.12em]">THE SPLIT</span>
          <span className="flex h-[22px] overflow-hidden rounded-full border-[2.5px] border-ink" aria-hidden="true">
            {counts.right > 0 && <span className="bg-lime" style={{ flex: counts.right }} />}
            {counts.wrong > 0 && <span className="border-l-2 border-ink bg-orange" style={{ flex: counts.wrong }} />}
            {counts.skipped > 0 && <span className="border-l-2 border-ink bg-white" style={{ flex: counts.skipped }} />}
          </span>
          <span className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-sm font-extrabold">
            <span>{counts.right} right</span>
            <span>{counts.wrong} wrong</span>
            <span>{counts.skipped} skipped</span>
          </span>
        </div>
        <div className="flex flex-col gap-1 rounded-[28px] bg-ink p-5 text-white">
          <span className="text-xs font-extrabold tracking-[0.12em] text-zinc-400">AURA EARNED</span>
          <span className="font-display text-[56px] leading-[1.05] font-extrabold tracking-[-0.05em] text-pink">+{counts.right * 10}</span>
          <span className="text-sm font-bold text-zinc-300">10 for every right answer.</span>
        </div>
      </section>

      <section aria-labelledby="ws-soft" className="page-wrap flex flex-wrap items-start gap-7 pt-14">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-[18px]">
          <h2 id="ws-soft" className="font-display text-[clamp(40px,4.6vw,64px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
            where it&rsquo;s still <span className="font-serif font-normal tracking-[-0.01em] italic">soft</span>
          </h2>
          <p className="text-base font-semibold text-zinc-700">
            We broke your topic into smaller pieces. The lower the bar, the more it needs you.
            {qs.some((q) => q.extra) ? " Questions from nearby topics aren't counted here." : ""}
          </p>
          {partRows.length === 0 && (
            <p className="rounded-[22px] border-[2.5px] border-dashed border-ink bg-white px-5 py-5 font-serif text-2xl italic">no breakdown this time: the sample bank had nothing on this topic yet.</p>
          )}
          <ul className="flex flex-col gap-3">
            {partRows.map((p) => {
              const weak = p.pct < 0.5;
              return (
                <li key={p.label} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-[22px] border-[2.5px] border-ink bg-white px-[18px] py-3.5">
                  <span className="flex-[0_0_200px] text-[17px] font-extrabold">{p.label}</span>
                  <span className="h-[18px] flex-[1_1_200px] overflow-hidden rounded-full border-2 border-ink bg-cream" aria-hidden="true">
                    <span className={`block h-full ${weak ? "bg-orange" : "bg-lime"}`} style={{ width: `${Math.round(p.pct * 100)}%` }} />
                  </span>
                  <span className="min-w-12 text-right font-display text-[22px] font-extrabold">{p.got}/{p.of}</span>
                  {weak && <span className="-rotate-3 rounded-full border-2 border-ink bg-orange px-2.5 py-0.5 text-xs font-extrabold tracking-[0.06em]">STILL WEAK</span>}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5">
          <h2 className="font-display text-[34px] font-extrabold tracking-[-0.04em]">your next move</h2>
          {weakest && weakest.pct < 1 && (
            <Link href={playHref({ ...cfg, topic: `${cfg.topic}: ${weakest.label}`, n: 10, heat: "warm" })} className="flex flex-col gap-1.5 rounded-[26px] border-[3px] border-ink bg-orange px-5 py-[18px] shadow-hard">
              <span className="text-xs font-extrabold tracking-[0.12em]">RECOMMENDED</span>
              <span className="font-display text-[26px] leading-[1.05] font-extrabold tracking-[-0.03em]">run it back on {weakest.label}</span>
              <span className="text-sm font-bold">10 fresh Qs · 10:00 · warm-up</span>
            </Link>
          )}
          {nextHeat ? (
            <Link href={playHref({ ...cfg, heat: nextHeat })} className="flex rotate-[0.8deg] flex-col gap-1.5 rounded-[26px] border-[3px] border-ink bg-white px-5 py-[18px]">
              <span className="font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em]">turn up the heat</span>
              <span className="text-sm font-bold">Same topic, {heatLabel(nextHeat)} · {qs.length} Qs · {minutesFor(qs.length)}:00</span>
            </Link>
          ) : (
            <Link href={playHref({ ...cfg, n: Math.min(60, qs.length + 10) })} className="flex rotate-[0.8deg] flex-col gap-1.5 rounded-[26px] border-[3px] border-ink bg-white px-5 py-[18px]">
              <span className="font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em]">go longer</span>
              <span className="text-sm font-bold">Same topic, brutal · {Math.min(60, qs.length + 10)} Qs · {minutesFor(Math.min(60, qs.length + 10))}:00</span>
            </Link>
          )}
          <Link href={notesHref} className="flex flex-col gap-1.5 rounded-[26px] border-[3px] border-ink bg-lilac px-5 py-[18px]">
            <span className="font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em]">read the notes first</span>
            <span className="text-sm font-bold">{note ? `${note.title}. Then come back and cook it again.` : "Then come back and cook it again."}</span>
          </Link>
          <Link href={builderHref()} className="self-start py-2 text-sm font-extrabold underline underline-offset-[3px]">pick a different weak spot</Link>
        </div>
      </section>

      <section aria-labelledby="ws-receipts" className="page-wrap flex flex-col gap-[18px] pt-16 pb-20">
        <div className="flex flex-wrap items-end justify-between gap-3.5">
          <h2 id="ws-receipts" className="font-display text-[clamp(40px,4.6vw,64px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
            the <span className="font-serif font-normal tracking-[-0.01em] italic">receipts</span>
          </h2>
          <div role="group" aria-label="Filter answers" className="flex flex-wrap gap-2">
            {(["all", "wrong", "skipped", "right"] as const).map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`min-h-[46px] cursor-pointer rounded-full border-[2.5px] border-ink px-4 text-[15px] font-extrabold ${filter === f ? "-rotate-2 bg-ink text-white" : "bg-white"}`}>
                {f} · {f === "all" ? qs.length : counts[f]}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 && <p className="rounded-[24px] border-[2.5px] border-dashed border-ink bg-white px-5 py-6 text-center font-serif text-2xl italic">nothing here. clean sheet.</p>}
        <ul className="flex flex-col gap-3">
          {shown.map(({ q, i, st }) => {
            const yours = result.answers[i];
            const optText = (k: Key) => q.opts[KEYS.indexOf(k)];
            return (
              <li key={q.id} className="flex flex-col gap-2.5 rounded-[24px] border-[2.5px] border-ink bg-white px-5 py-[18px]">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-display text-xl font-extrabold">Q{i + 1}</span>
                  <span className={`rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold tracking-[0.06em] ${st === "right" ? "bg-lime" : st === "wrong" ? "bg-orange" : "bg-zinc-200"}`}>
                    {st === "right" ? "nailed it" : st === "wrong" ? "missed" : "skipped"}
                  </span>
                  <span className="text-xs font-bold tracking-[0.06em] text-zinc-600">{q.tag}{q.extra ? " · NEARBY TOPIC" : ""}</span>
                </div>
                <h3 className="font-display text-[22px] leading-[1.2] font-extrabold tracking-[-0.02em]">{q.text}</h3>
                <div className="flex flex-wrap gap-2 text-[15px] font-bold">
                  <span className={`rounded-xl border-2 border-ink px-3 py-1.5 ${st === "wrong" ? "bg-[#FFD3C2] line-through" : st === "right" ? "bg-lime" : "bg-cream"}`}>
                    you: {yours ? optText(yours) : "skipped"}
                  </span>
                  {st !== "right" && <span className="rounded-xl border-2 border-ink bg-lime px-3 py-1.5">answer: {optText(q.correct)}</span>}
                </div>
                <p className="text-[15px] leading-[1.55] font-medium text-zinc-700">{q.why}</p>
              </li>
            );
          })}
        </ul>
        {mock.notice && <p className="text-[13px] text-zinc-600">{mock.notice}</p>}
      </section>

      <SiteFooter />
    </div>
  );
}
