"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { BackLink } from "@/components/BackLink";
import Gate from "@/components/Gate";
import { toast } from "@/components/toast";
import { ArrowCircle, Check, Chinu, Cross, Flame, Grain, Marquee, Sparkle } from "@/components/ui";
import { api, ApiError, errorText, refreshAll } from "@/lib/api";
import type { AnswerResult, PowerResult, QuizView as QuizData, StopResult } from "@/lib/types";
import { useBookmarks } from "@/lib/user";

const KEYS = ["a", "b", "c", "d"] as const;
const WIN_LINES = ["that's a W.", "ate.", "understood the assignment.", "no cap, correct."];
const LOSS_LINES = ["bro thought.", "L. but we learn.", "it's okay bestie.", "plot twist: wrong."];
const CONFETTI_COLORS = ["#D4FF3F", "#FF8AD1", "#2F5BFF", "#FFFFFF", "#B9A6FF", "#0B0B0F"];
/** Each question gets its own background, in turn. */
const BGS = ["#FF6A2B", "#B9A6FF", "#FF8AD1", "#7CF0FF", "#FFB443"];

type Key = (typeof KEYS)[number];
type Pick = Key | "skip";
type Outcome = "ok" | "bad" | "skip";
type Mode = "daily" | "practice" | "speed" | "mistakes" | "saved";
type Revealed = QuizData["answers"][number];

/** Heading for each way into the quiz, and where "done" goes if there's no page to return to. */
const MODES: Record<Mode, { title: string; sub: string; home: string }> = {
  daily: { title: "daily drop", sub: "today's 15", home: "/dashboard" },
  practice: { title: "practice", sub: "no timer, take it easy", home: "/jk-gk" },
  speed: { title: "speed round", sub: "60 seconds, go", home: "/jk-gk" },
  mistakes: { title: "fix my mistakes", sub: "your Ls, round two", home: "/dashboard" },
  saved: { title: "saved ones", sub: "from your bookmarks", home: "/saved" },
};

type Query = { get(name: string): string | null };

/** Where "back" goes. Practice and speed rounds go back to the subject they came from. */
function homeFor(mode: Mode, set: string | null) {
  if (mode !== "practice" && mode !== "speed") return MODES[mode].home;
  return set === "static" ? "/static-gk" : set === "ca" ? "/current-affairs" : "/jk-gk";
}

/** What the link asks the server to build. */
function startBody(mode: Mode, query: Query) {
  const topic = query.get("topic") ?? undefined;
  if (mode === "saved") return { mode, ids: (query.get("ids") ?? "").split(",").filter(Boolean).slice(0, 60) };
  if (mode === "practice" || mode === "speed") {
    const set = query.get("set");
    return { mode, topic, set: set === "static" || set === "ca" ? set : ("jk" as const) };
  }
  if (mode === "mistakes") return { mode, topic };
  return { mode };
}

/** Seconds left on a server deadline, ticking once a second. Null when there is no clock. */
function useClock(seconds: number | null, stopped: boolean) {
  const [deadline] = useState(() => (seconds === null ? null : Date.now() + seconds * 1000));
  const read = useCallback(() => (deadline === null ? 0 : Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), [deadline]);
  const [left, setLeft] = useState(read);
  useEffect(() => {
    if (deadline === null || stopped) return;
    const t = setInterval(() => setLeft(read()), 250);
    return () => clearInterval(t);
  }, [deadline, stopped, read]);
  return left;
}

const LOADING = <div className="min-h-screen bg-orange" aria-busy="true" />;

export default function QuizView() {
  return (
    <Suspense fallback={LOADING}>
      <QuizRoute />
    </Suspense>
  );
}

function QuizRoute() {
  const query = useSearchParams();
  // A new key restarts the quiz when the link asks for a different set.
  return <Gate fallback={LOADING}>{() => <Starter key={query.toString()} query={query} />}</Gate>;
}

/** Asks the server for the set (or today's drop, to resume it), then hands over to the quiz. */
function Starter({ query }: { query: Query }) {
  const router = useRouter();
  const asked = query.get("mode");
  const mode: Mode = asked && Object.hasOwn(MODES, asked) ? (asked as Mode) : "daily";
  const [data, setData] = useState<QuizData | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  // Starting creates an attempt, so it must happen once even when React runs effects twice.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api<QuizData>("/api/quiz", { body: startBody(mode, query) })
      .then((d) => {
        // Today's drop is already done: the results page has it.
        if (d.mode === "daily" && d.finished) router.replace("/results");
        else setData(d);
      })
      .catch((e) => setError(e instanceof ApiError ? e : new ApiError(0, errorText(e))));
  }, [mode, query, router]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-orange px-6 text-center text-ink">
        <Chinu width={110} mood="sad" />
        <p className="max-w-[520px] font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em]">{error.message}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {error.code === "plan_limit" && (
            <Link href="/pricing" className="flex min-h-[52px] items-center rounded-full border-[3px] border-ink bg-lime px-6 font-display text-lg font-extrabold">see Pro</Link>
          )}
          <BackLink href={homeFor(mode, query.get("set"))} className="flex min-h-[52px] items-center rounded-full bg-ink px-6 font-display text-lg font-extrabold text-white">take me back</BackLink>
        </div>
      </div>
    );
  }
  if (!data) return LOADING;
  return <Quiz data={data} />;
}

function Quiz({ data }: { data: QuizData }) {
  const mode = data.mode as Mode;
  const daily = mode === "daily";
  const info = MODES[mode];
  const home = homeFor(mode, data.set);
  const questions = data.questions;
  const total = questions.length;
  const limit = data.limit;

  const { isSaved, setSaved } = useBookmarks();
  // Everything the server has revealed so far, by question number.
  const [answers, setAnswers] = useState<Revealed[]>(() => [...data.answers].sort((a, b) => a.idx - b.idx));
  const firstOpen = (() => {
    const done = new Set(data.answers.map((a) => a.idx));
    const i = questions.findIndex((_, n) => !done.has(n));
    return i === -1 ? Math.max(0, total - 1) : i;
  })();
  const [idx, setIdx] = useState(firstOpen);
  const [aura, setAura] = useState(data.aura);
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState<Key[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const [usedFifty, setUsedFifty] = useState(data.powers.fifty !== undefined);
  const [usedHint, setUsedHint] = useState(data.powers.hint !== undefined);
  const [finished, setFinished] = useState(data.finished || data.answers.length >= total);
  const timeLeft = useClock(limit === null ? null : data.secondsLeft, finished);
  const timeUp = limit !== null && timeLeft === 0;
  const over = finished || timeUp;
  const stopped = useRef(false);

  // The clock ran out: tell the server so the attempt closes now (it would anyway, a little later).
  useEffect(() => {
    if (!timeUp || stopped.current) return;
    stopped.current = true;
    api<StopResult>(`/api/quiz/${data.id}/stop`, { method: "POST" })
      .then((r) => setAura(r.aura))
      .catch(() => undefined)
      .finally(() => {
        setFinished(true);
        void refreshAll("/api/");
      });
  }, [timeUp, data.id]);

  // A power-up used on this question before a reload: show it again.
  const reshown = useRef(false);
  useEffect(() => {
    if (reshown.current) return;
    reshown.current = true;
    const open = !data.answers.some((a) => a.idx === firstOpen);
    if (!open || data.finished) return;
    for (const kind of ["fifty", "hint"] as const) {
      if (data.powers[kind] !== firstOpen) continue;
      api<PowerResult>(`/api/quiz/${data.id}/power`, { body: { idx: firstOpen, kind } })
        .then((r) => ("hide" in r ? setHidden(r.hide as Key[]) : setHint(r.hint)))
        .catch(() => undefined);
    }
  }, [data, firstOpen]);

  const q = questions[idx];
  const shown = answers.find((a) => a.idx === idx) ?? null;
  const picked: Pick | null = shown?.pick ?? null;
  const bookmarked = isSaved(q.id);
  const revealed = picked !== null;
  const skipped = picked === "skip";
  const won = !!shown && shown.outcome === "ok";
  const isLast = idx === total - 1;
  const correctKey = shown?.correct;

  const outcomeAt = (i: number) => answers.find((a) => a.idx === i)?.outcome as Outcome | undefined;
  const right = answers.filter((a) => a.outcome === "ok").length;
  const current = idx;
  // Right answers in a row, up to the last one answered.
  let combo = 0;
  for (let i = revealed ? idx : idx - 1; i >= 0 && outcomeAt(i) === "ok"; i--) combo++;

  function toggleSaved() {
    void setSaved(q.id, !bookmarked);
    if (bookmarked) toast("removed from saved.");
    else toast("saved. it's waiting for you under Saved.", { label: "see saved", href: "/saved" });
  }

  async function answer(choice: Pick) {
    if (revealed || over || busy) return;
    setBusy(true);
    try {
      const r = await api<AnswerResult>(`/api/quiz/${data.id}/answer`, { body: { idx, pick: choice } });
      setAnswers((list) => [...list.filter((a) => a.idx !== r.idx), r]);
      setAura(r.total);
      if (r.finished) {
        setFinished(true);
        void refreshAll("/api/");
      }
    } catch (e) {
      if (e instanceof ApiError && (e.code === "time_up" || e.code === "finished")) {
        setFinished(true);
        toast(e.message);
      } else if (e instanceof ApiError && e.code === "answered") {
        // Answered in another tab: reload what the server has.
        const fresh = await api<QuizData>(`/api/quiz/${data.id}`).catch(() => null);
        if (fresh) setAnswers(fresh.answers);
      } else {
        toast(errorText(e));
      }
    } finally {
      setBusy(false);
    }
  }

  async function power(kind: "fifty" | "hint") {
    if (revealed || over || busy) return;
    setBusy(true);
    try {
      const r = await api<PowerResult>(`/api/quiz/${data.id}/power`, { body: { idx, kind } });
      if ("hide" in r) {
        setHidden(r.hide as Key[]);
        setUsedFifty(true);
      } else {
        setHint(r.hint);
        setUsedHint(true);
      }
    } catch (e) {
      if (e instanceof ApiError && e.code === "used") {
        if (kind === "fifty") setUsedFifty(true);
        else setUsedHint(true);
      }
      toast(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function next() {
    setIdx((i) => Math.min(total - 1, i + 1));
    setHidden([]);
    setHint(null);
  }

  let chinuSays = limit === null ? "take your time. no timer here." : "take your time. or don't. the timer is ticking.";
  if (hint && !revealed) chinuSays = hint;
  if (revealed) chinuSays = skipped ? "skipped. smart if you were guessing." : won ? "see? you're literally him. or her. or them." : "happens to the best of us. read the why.";

  if (timeUp && !revealed) chinuSays = "time's up. pencils down, bestie.";

  const locked = revealed || over || busy;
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
        {right} of {answers.length} right{timeUp && answers.length < total ? " before the clock ran out" : ""}.
      </p>
      <BackLink href={home} className={finishCls}>
        done, take me back <ArrowCircle size={50} icon="right" />
      </BackLink>
    </div>
  );

  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, "0");
  const ring = 113 * (timeLeft / (limit ?? 1));

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden text-ink transition-[background] duration-400" style={{ background: BGS[idx % BGS.length] }}>
      <Grain id="grain-quiz" />

      {/* ── Top bar ── */}
      <div className="page-wrap relative flex w-full flex-col gap-4 pt-[22px]">
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <div className="flex items-center gap-3.5">
            <BackLink href={home} aria-label="Quit quiz" className="flex size-[52px] items-center justify-center rounded-full bg-ink text-white">
              <Cross size={22} />
            </BackLink>
            <span className="flex flex-col">
              <span className="font-display text-2xl leading-none font-extrabold tracking-[-0.02em]">{info.title}</span>
              <span className="font-serif text-[21px] leading-[1.1] italic">{data.topic ?? data.sub ?? info.sub}</span>
            </span>
            {data.live !== null && data.live > 1 && (
              <span className="flex items-center gap-2 rounded-full bg-ink px-3 py-[7px] text-[13px] font-bold text-white max-sm:hidden">
                <span className="anim-pulse block size-2 rounded-full bg-lime" />{data.live.toLocaleString("en-IN")} people in today&apos;s drop rn
              </span>
            )}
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
            const o = outcomeAt(i);
            if (o) bg = o === "ok" ? "#D4FF3F" : o === "skip" ? "#FFFFFF" : "#FF8AD1";
            if (i === current) bg = revealed ? (won ? "#D4FF3F" : skipped ? "#FFFFFF" : "#FF8AD1") : "#0B0B0F";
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
            <button type="button" className={powerCls(usedFifty)} disabled={usedFifty || locked} onClick={() => power("fifty")}>50/50</button>
            <button type="button" className={powerCls(usedHint)} disabled={usedHint || locked} onClick={() => power("hint")}>ask chinu</button>
            <button type="button" className={powerCls(false)} disabled={locked} onClick={() => answer("skip")}>skip (−5 aura)</button>
          </div>

          {q.opts.map((text, i) => {
            const key = KEYS[i];
            const gone = hidden.includes(key) && !revealed;
            const isRight = revealed && key === correctKey;
            const isWrong = revealed && key === picked && key !== correctKey;
            let look = "bg-white shadow-hard cursor-pointer";
            if (gone) look = "bg-transparent border-dashed opacity-35 line-through cursor-default";
            else if (isRight) look = "bg-lime shadow-[7px_7px_0_#0B0B0F] -rotate-[1.5deg] scale-[1.03]";
            else if (isWrong) look = "anim-shake bg-ink text-pink! shadow-[3px_3px_0_#FFFFFF] line-through";
            else if (revealed) look = "bg-white opacity-45";
            else if (over) look = "bg-white opacity-45 cursor-default";
            else if (busy) look = "bg-white shadow-hard cursor-wait";
            return (
              <button
                key={`${idx}-${key}`}
                type="button"
                disabled={gone || locked}
                aria-busy={busy || undefined}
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
                <p className="text-base leading-[1.55]">{shown?.why || (skipped ? `The answer was ${correctKey?.toUpperCase()}.` : "")}</p>
              </div>
              {isLast || over ? (
                finish
              ) : (
                <button type="button" onClick={next} className="mt-1.5 flex h-[72px] cursor-pointer items-center justify-between rounded-full bg-ink pr-2.5 pl-[30px] font-display text-2xl font-extrabold text-white shadow-[6px_6px_0_#FFFFFF]">
                  next one, let's go <ArrowCircle size={54} bg="#D4FF3F" color="#0B0B0F" icon="right" />
                </button>
              )}
            </>
          ) : over ? (
            finish
          ) : (
            <p className="mt-2 font-serif text-[30px] leading-[1.1] italic">lock in. no googling, we see you.</p>
          )}
          {data.note && <p className="text-sm font-bold">{data.note}</p>}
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
