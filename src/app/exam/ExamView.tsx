"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { Chinu, Sparkle } from "@/components/ui";
import { answerOf, EXAM_PAPER } from "@/data/bank";
import { EXAM_SECTIONS } from "@/data/sample";
import { useMistakes, useMockResults, type MockResult } from "@/lib/progress";
import { WithQuery } from "@/lib/query";
import { initialOf, useProfile } from "@/lib/user";

type Key = "a" | "b" | "c" | "d";
type CellState = "answered" | "marked" | "skipped" | "fresh";

const TOTAL = EXAM_PAPER.length;
const START_SECONDS = 2 * 3600;
const WRONG_PENALTY = 0.25;
const STATES: CellState[] = ["answered", "marked", "skipped", "fresh"];
const two = (n: number) => String(n).padStart(2, "0");
const KEYS: Key[] = ["a", "b", "c", "d"];

const CELL_LOOK: Record<CellState, string> = {
  answered: "bg-lime border-ink text-ink",
  marked: "bg-lilac border-ink text-ink",
  skipped: "bg-pink border-ink text-ink",
  fresh: "bg-white border-zinc-400 text-zinc-600",
};
const CELL_LABEL: Record<CellState, string> = {
  answered: "answered",
  marked: "marked for review",
  skipped: "seen, not answered",
  fresh: "not visited",
};

const blankState = () => ({ answers: {} as Record<number, Key>, visited: { 1: true } as Record<number, boolean>, marked: {} as Record<number, boolean> });

function markPaper(answers: Record<number, Key>, seconds: number): MockResult {
  let right = 0;
  let wrong = 0;
  const sections = EXAM_SECTIONS.map((s) => ({ label: s.label, right: 0, of: 10 }));
  EXAM_PAPER.forEach((q, i) => {
    const mine = answers[i + 1];
    if (!mine) return;
    if (mine === q.correct) {
      right++;
      sections[Math.floor(i / 10)].right++;
    } else wrong++;
  });
  return { right, wrong, skipped: TOTAL - right - wrong, score: right - wrong * WRONG_PENALTY, seconds, sections };
}

const sectionOf = (n: number) => EXAM_SECTIONS[Math.min(3, Math.floor((n - 1) / 10))];

export default function ExamView() {
  return <WithQuery>{(query) => <Sitting test={query.get("test") ?? "Patwari Full Mock 02"} />}</WithQuery>;
}

/** Holds the attempt number, so "take it again" starts from a clean paper. */
function Sitting({ test }: { test: string }) {
  const [run, setRun] = useState(1);
  return <Exam key={`${test}-${run}`} test={test} onRetake={() => setRun(run + 1)} />;
}

function Exam({ test, onRetake }: { test: string; onRetake: () => void }) {
  const [cur, setCur] = useState(1);
  const [{ answers, visited, marked }, setProgress] = useState(blankState);
  const [dialog, setDialog] = useState<"submit" | "leave" | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [left, setLeft] = useState(START_SECONDS);
  const [profile] = useProfile();
  const [, setResults] = useMockResults();
  const { record } = useMistakes();
  const over = submitted || left === 0;

  useEffect(() => {
    if (!over) return;
    const result = markPaper(answers, START_SECONDS - left);
    setResults((r) => ({ ...r, [test]: result }));
    record(EXAM_PAPER.flatMap((q, i) => (answers[i + 1] ? [[q.savedId, answers[i + 1] !== q.correct] as [string | number, boolean]] : [])));
    window.scrollTo(0, 0);
    // Marked once, when the paper closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  useEffect(() => {
    if (over) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [over]);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDialog(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  const hours = Math.floor(left / 3600);
  const mins = Math.floor((left % 3600) / 60);
  const clock = `${two(hours)}:${two(mins)}:${two(left % 60)}`;

  const section = sectionOf(cur);
  const q = EXAM_PAPER[cur - 1];
  const picked = answers[cur];

  const stateOf = (n: number): CellState => (marked[n] ? "marked" : answers[n] ? "answered" : visited[n] ? "skipped" : "fresh");
  const counts: Record<CellState, number> = { answered: 0, marked: 0, skipped: 0, fresh: 0 };
  for (let n = 1; n <= TOTAL; n++) counts[stateOf(n)]++;

  const go = (n: number) => {
    const t = Math.max(1, Math.min(TOTAL, n));
    setCur(t);
    setProgress((p) => ({ ...p, visited: { ...p.visited, [t]: true } }));
  };
  const pick = (k: Key) => setProgress((p) => ({ ...p, answers: { ...p.answers, [cur]: k } }));
  const clear = () =>
    setProgress((p) => {
      const a = { ...p.answers };
      delete a[cur];
      return { ...p, answers: a };
    });
  const saveNext = () => {
    setProgress((p) => {
      const m = { ...p.marked };
      delete m[cur];
      return { ...p, marked: m };
    });
    if (cur === TOTAL) setDialog("submit");
    else go(cur + 1);
  };
  const markNext = () => {
    setProgress((p) => ({ ...p, marked: { ...p.marked, [cur]: true } }));
    go(cur + 1);
  };

  if (over) {
    return <Report test={test} answers={answers} seconds={START_SECONDS - left} timeUp={left === 0} onRetake={onRetake} />;
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-cream text-ink">
      <header className="border-b-[3px] border-ink bg-ink text-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3.5 px-[clamp(16px,3vw,36px)] py-3.5">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 font-display text-[22px] font-extrabold tracking-[-0.03em]">
              <Sparkle size={22} fill="#D4FF3F" />
              curryaf
            </span>
            <span className="h-7 w-[1.5px] bg-zinc-700" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="font-display text-lg leading-[1.1] font-extrabold tracking-[-0.02em]">{test}</span>
              <span className="text-xs font-semibold text-zinc-400">{profile.name} · {profile.district} · sample marking: +1 right, −0.25 wrong</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex flex-col items-end">
              <span className="text-[11px] font-extrabold tracking-[0.14em] text-zinc-400">TIME LEFT</span>
              <span className="font-display text-[30px] leading-none font-extrabold tracking-[-0.02em] text-lime tabular-nums">{clock}</span>
            </span>
            <button type="button" onClick={() => setDialog("leave")} className="min-h-12 cursor-pointer rounded-full border-[1.5px] border-zinc-600 px-4 text-sm font-extrabold text-white">
              leave
            </button>
            <button type="button" onClick={() => setDialog("submit")} className="min-h-12 cursor-pointer rounded-full bg-pink px-[22px] font-display text-base font-extrabold text-ink">
              submit test
            </button>
          </div>
        </div>
        <div role="tablist" aria-label="Sections" className="mx-auto flex max-w-[1360px] flex-wrap gap-2 px-[clamp(16px,3vw,36px)] pb-3">
          {EXAM_SECTIONS.map((s) => {
            const on = s.id === section.id;
            let done = 0;
            for (let n = s.from; n < s.from + 10; n++) if (answers[n]) done++;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => go(s.from)}
                className={`min-h-10 cursor-pointer rounded-full px-4 text-sm font-extrabold ${on ? "bg-lime text-ink" : "border-[1.5px] border-zinc-700 text-white"}`}
              >
                {s.label} <span className="font-bold opacity-75">· {done}/10</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto box-border flex w-full max-w-[1360px] flex-1 flex-wrap items-start gap-7 px-[clamp(16px,3vw,36px)] pt-7 pb-10">
        <section className="flex min-w-0 flex-[999_1_620px] flex-col gap-[18px]">
          <div key={cur} className="anim-in flex flex-col gap-5 rounded-[32px] border-[3px] border-ink bg-white p-7 shadow-hard">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="flex items-baseline gap-1">
                <span className="font-serif text-[26px] italic">q</span>
                <span className="font-display text-[40px] leading-none font-extrabold tracking-[-0.05em]">{String(cur).padStart(2, "0")}</span>
                <span className="font-display text-lg font-extrabold">/{TOTAL}</span>
              </span>
              <span className="flex flex-wrap gap-2">
                <span className="rounded-full border-2 border-ink bg-cream px-3 py-1 text-xs font-extrabold tracking-[0.06em]">{q.tag}</span>
                {marked[cur] && <span className="rounded-full border-2 border-ink bg-lilac px-3 py-1 text-xs font-extrabold">marked for review</span>}
              </span>
            </div>
            <h1 className="font-display text-[clamp(28px,2.6vw,38px)] leading-[1.12] font-extrabold tracking-[-0.03em]">{q.text}</h1>
            <div role="radiogroup" aria-label="Answer options" className="flex flex-col gap-2.5">
              {q.opts.map((text, i) => {
                const k = KEYS[i];
                const on = picked === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => pick(k)}
                    className={`flex min-h-16 w-full cursor-pointer items-center gap-3.5 rounded-[20px] py-2 pr-[18px] pl-2.5 text-left text-lg font-bold ${on ? "border-[3px] border-ink bg-lime shadow-[4px_4px_0_#0B0B0F]" : "border-[2.5px] border-zinc-300 bg-white"}`}
                  >
                    <span className={`flex size-[42px] shrink-0 items-center justify-center rounded-full font-serif text-2xl italic ${on ? "bg-ink text-lime" : "border-2 border-ink bg-cream"}`}>{k}</span>
                    <span className="flex-1">{text}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap justify-between gap-2.5">
            <div className="flex flex-wrap gap-2.5">
              <button type="button" disabled={cur === 1} onClick={() => go(cur - 1)} className="min-h-[52px] cursor-pointer disabled:cursor-default disabled:opacity-40 rounded-full border-[2.5px] border-ink bg-white px-5 text-[15px] font-extrabold">← previous</button>
              <button type="button" disabled={!picked} onClick={clear} className="min-h-[52px] cursor-pointer disabled:cursor-default disabled:opacity-40 rounded-full border-[2.5px] border-ink bg-white px-5 text-[15px] font-extrabold">clear answer</button>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={markNext} className="min-h-[52px] cursor-pointer rounded-full border-[2.5px] border-ink bg-lilac px-5 text-[15px] font-extrabold shadow-hard-sm">mark for review &amp; next</button>
              <button type="button" onClick={saveNext} className="flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-full bg-ink pr-2 pl-[22px] font-display text-[17px] font-extrabold text-lime shadow-[3px_3px_0_#FF8AD1]">
                {cur === TOTAL ? "save & review" : "save & next"}
                <span className="flex size-[38px] items-center justify-center rounded-full bg-lime text-ink">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
              </button>
            </div>
          </div>
          <p className="text-[13px] text-zinc-600">Answers are hidden until you submit, just like the real exam. Skipping is safer than guessing when unsure.</p>
        </section>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-[28px] border-[3px] border-ink bg-white p-5 shadow-hard">
          <div className="flex items-center gap-3">
            <span className="flex size-[46px] items-center justify-center rounded-full border-[2.5px] border-ink font-display text-xl font-extrabold" style={{ background: profile.avatar }}>{initialOf(profile.name)}</span>
            <span className="flex flex-col">
              <span className="font-extrabold">question palette</span>
              <span className="text-[13px] font-semibold text-zinc-600">tap any number to jump</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[13px] font-bold">
            {(["answered", "marked", "skipped", "fresh"] as CellState[]).map((st) => (
              <span key={st} className="flex items-center gap-2">
                <span className={`size-[22px] rounded-[7px] border-2 ${CELL_LOOK[st]}`} />
                {st === "skipped" ? "seen, skipped" : st === "fresh" ? "not visited" : st} · {counts[st]}
              </span>
            ))}
          </div>
          {EXAM_SECTIONS.map((s) => (
            <div key={s.id} className="flex flex-col gap-1.5">
              <span className="text-[11px] font-extrabold tracking-[0.12em] text-zinc-600">
                {s.label.toUpperCase()} · {s.from}–{s.from + 9}
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: 10 }, (_, i) => {
                  const n = s.from + i;
                  const st = stateOf(n);
                  const isCur = n === cur;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => go(n)}
                      aria-label={`Question ${n}, ${CELL_LABEL[st]}`}
                      aria-current={isCur ? "step" : undefined}
                      className={`h-[38px] cursor-pointer rounded-[10px] border-2 text-[13px] font-extrabold ${CELL_LOOK[st]} ${isCur ? "scale-[1.08] outline-[3px] outline-offset-2 outline-ink" : ""}`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>
      </main>

      {dialog && (
        <div className="fixed inset-0 z-10 flex items-start justify-center bg-ink/70 px-4 pt-[14vh]">
          <div role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="anim-in flex w-full max-w-[520px] flex-col gap-4 rounded-[32px] border-[3px] border-ink bg-white p-7 shadow-[8px_8px_0_#D4FF3F]">
            <h2 id="dialog-title" className="font-display text-[40px] leading-none font-extrabold tracking-[-0.05em]">
              {dialog === "submit" ? "submit" : "leave"} <span className="font-serif font-normal tracking-normal italic">for real?</span>
            </h2>
            {dialog === "submit" ? (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  {STATES.map((st) => (
                    <div key={st} className={`rounded-[18px] border-2 border-ink p-3 ${st === "fresh" ? "bg-cream" : CELL_LOOK[st]}`}>
                      <span className="block text-xs font-extrabold tracking-[0.1em]">{st === "fresh" ? "NOT VISITED" : st.toUpperCase()}</span>
                      <span className="font-display text-[34px] font-extrabold">{counts[st]}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[15px] leading-normal font-semibold">You still have {hours}h {mins}m. Once you submit, answers lock.</p>
              </>
            ) : (
              <p className="text-[15px] leading-normal font-semibold">Your answers on this screen won&apos;t be kept.</p>
            )}
            <div className="flex flex-wrap gap-2.5">
              <button type="button" autoFocus onClick={() => setDialog(null)} className="min-h-14 flex-1 cursor-pointer rounded-full border-[2.5px] border-ink bg-white font-display text-[17px] font-extrabold">keep going</button>
              {dialog === "submit" ? (
                <button type="button" onClick={() => setSubmitted(true)} className="min-h-14 flex-1 cursor-pointer rounded-full bg-ink font-display text-[17px] font-extrabold text-lime">submit anyway</button>
              ) : (
                <BackLink href="/mock-tests" className="flex min-h-14 flex-1 items-center justify-center rounded-full bg-ink font-display text-[17px] font-extrabold text-lime">leave test</BackLink>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Report({ test, answers, seconds, timeUp, onRetake }: { test: string; answers: Record<number, Key>; seconds: number; timeUp: boolean; onRetake: () => void }) {
  const [reviewing, setReviewing] = useState(false);
  const r = markPaper(answers, seconds);
  const tiles: [string, string | number, string][] = [
    ["RIGHT", r.right, "bg-lime"],
    ["WRONG", r.wrong, "bg-pink"],
    ["NOT ANSWERED", r.skipped, "bg-cream"],
    ["TIME USED", `${Math.floor(seconds / 60)}m ${seconds % 60}s`, "bg-lilac"],
  ];

  return (
    <div className="flex min-h-screen justify-center bg-cream px-4 py-10 text-ink">
      <main className="anim-in flex w-full max-w-[720px] flex-col gap-4 self-start rounded-[32px] border-[3px] border-ink bg-white p-7 shadow-[8px_8px_0_#D4FF3F]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-[48px] leading-none font-extrabold tracking-[-0.05em]">{timeUp ? "time's up." : "submitted."}</h1>
            <p className="text-lg font-bold">{test}</p>
          </div>
          <Chinu width={80} mood={r.right >= TOTAL / 2 ? "big" : "sad"} decorative />
        </div>
        <div className="flex flex-col rounded-[24px] bg-ink px-6 py-5 text-white">
          <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-400">SCORE</span>
          <span className="flex items-baseline gap-2">
            <span className="font-display text-[72px] leading-none font-extrabold tracking-[-0.06em] text-lime">{r.score.toFixed(2)}</span>
            <span className="font-display text-2xl font-extrabold">/{TOTAL}</span>
          </span>
          <span className="text-sm font-bold text-zinc-300">sample marking: +1 for right, −{WRONG_PENALTY} for wrong</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {tiles.map(([label, value, bg]) => (
            <div key={label} className={`rounded-[18px] border-2 border-ink p-3 ${bg}`}>
              <span className="block text-xs font-extrabold tracking-[0.1em]">{label}</span>
              <span className="font-display text-[28px] font-extrabold">{value}</span>
            </div>
          ))}
        </div>
        <h2 className="mt-2 text-xs font-extrabold tracking-[0.14em]">SECTION BY SECTION</h2>
        {r.sections.map((s) => (
          <div key={s.label} className="flex items-center gap-3">
            <span className="w-[140px] text-sm font-bold">{s.label}</span>
            <span className="block h-4 flex-1 overflow-hidden rounded-full border-2 border-ink" aria-hidden="true">
              <span className="block h-full bg-lime" style={{ width: `${(s.right / s.of) * 100}%` }} />
            </span>
            <span className="w-12 text-right font-display text-lg font-extrabold">{s.right}/{s.of}</span>
          </div>
        ))}
        <button type="button" aria-expanded={reviewing} onClick={() => setReviewing(!reviewing)} className="min-h-14 cursor-pointer rounded-full border-[2.5px] border-ink bg-lilac px-5 font-display text-[17px] font-extrabold">
          {reviewing ? "hide the review" : "review all answers"}
        </button>
        {reviewing && (
          <ol className="flex flex-col gap-2.5">
            {EXAM_PAPER.map((q, i) => {
              const mine = answers[i + 1];
              const ok = mine === q.correct;
              return (
                <li key={i} className="flex flex-col gap-1.5 rounded-[20px] border-2 border-ink px-4 py-3">
                  <span className="text-xs font-extrabold tracking-[0.08em] text-zinc-600">Q{i + 1} · {q.tag}</span>
                  <span className="font-display text-lg leading-[1.2] font-extrabold">{q.text}</span>
                  <span className="flex flex-wrap gap-2 text-sm font-bold">
                    <span className={`rounded-full border-2 border-ink px-3 py-1 ${!mine ? "bg-cream" : ok ? "bg-lime" : "bg-pink line-through"}`}>you: {mine ? q.opts[KEYS.indexOf(mine)] : "not answered"}</span>
                    {!ok && <span className="rounded-full border-2 border-ink bg-lime px-3 py-1">answer: {answerOf(q)}</span>}
                  </span>
                  <span className="text-sm leading-normal">{q.why}</span>
                </li>
              );
            })}
          </ol>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Link href="/mock-tests" className="flex min-h-14 flex-1 items-center justify-center rounded-full bg-ink px-5 font-display text-[17px] font-extrabold text-lime">back to mock tests</Link>
          <button type="button" onClick={onRetake} className="min-h-14 flex-1 cursor-pointer rounded-full border-[2.5px] border-ink px-5 font-display text-[17px] font-extrabold">take it again</button>
          <Link href="/dashboard" className="flex min-h-14 flex-1 items-center justify-center rounded-full border-[2.5px] border-ink px-5 font-display text-[17px] font-extrabold">go to dashboard</Link>
        </div>
      </main>
    </div>
  );
}
