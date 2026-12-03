"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackLink } from "@/components/BackLink";
import Gate from "@/components/Gate";
import { toast } from "@/components/toast";
import { Chinu, Sparkle } from "@/components/ui";
import { api, ApiError, errorText, useApi } from "@/lib/api";
import { WithQuery } from "@/lib/query";
import type { Hall, MockReport, SignedInMe } from "@/lib/types";
import { initialOf } from "@/lib/user";

type Key = "a" | "b" | "c" | "d";
type CellState = "answered" | "marked" | "skipped" | "fresh";
type Student = SignedInMe & { profile: NonNullable<SignedInMe["profile"]> };
type Save = { pick: Key | null; marked?: boolean };

const STATES: CellState[] = ["answered", "marked", "skipped", "fresh"];
const KEYS: Key[] = ["a", "b", "c", "d"];
const two = (n: number) => String(n).padStart(2, "0");
/** Marks come in quarters, from negative marking. */
const marks = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ""));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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

const LOADING = <div className="min-h-screen bg-cream" aria-busy="true" />;
const BIG_BUTTON = "flex min-h-14 flex-1 items-center justify-center rounded-full px-5 font-display text-[17px] font-extrabold";

export default function ExamView() {
  return (
    <Gate fallback={LOADING}>
      {(me) => <WithQuery>{(query) => <Entry me={me} id={query.get("id")} sitting={query.get("sitting")} />}</WithQuery>}
    </Gate>
  );
}

function Entry({ me, id, sitting }: { me: Student; id: string | null; sitting: string | null }) {
  const router = useRouter();
  const [run, setRun] = useState(1);
  useEffect(() => {
    if (!id && !sitting) router.replace("/mock-tests#pick");
  }, [id, sitting, router]);
  if (sitting) return <SavedReport id={sitting} />;
  if (!id) return LOADING;
  // A new run key remounts the starter, so "take it again" opens a fresh paper.
  return <Starter key={`${id}-${run}`} id={id} me={me} onRetake={() => setRun((r) => r + 1)} />;
}

/** Opens the paper once (or carries on with an unfinished sitting). */
function Starter({ id, me, onRetake }: { id: string; me: Student; onRetake: () => void }) {
  const [hall, setHall] = useState<Hall | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api<Hall>(`/api/mocks/${encodeURIComponent(id)}/start`, { method: "POST" })
      .then(setHall)
      .catch((e) => setError(e instanceof ApiError ? e : new ApiError(0, errorText(e))));
  }, [id]);
  if (error) return <Problem error={error} />;
  if (!hall) return LOADING;
  return <Exam hall={hall} me={me} onRetake={onRetake} />;
}

function Problem({ error }: { error: ApiError }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-cream px-6 text-center text-ink">
      <Chinu width={110} mood="sad" />
      <p className="max-w-[520px] font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em]">{error.message}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {(error.code === "plan_required" || error.code === "plan_limit") && (
          <Link href="/pricing" className="flex min-h-[52px] items-center rounded-full border-[3px] border-ink bg-lime px-6 font-display text-lg font-extrabold">see Pro</Link>
        )}
        <BackLink href="/mock-tests" className="flex min-h-[52px] items-center rounded-full bg-ink px-6 font-display text-lg font-extrabold text-white">back to mock tests</BackLink>
      </div>
    </div>
  );
}

/** Seconds left until a server deadline, read from the wall clock so a background tab stays right. */
function useCountdown(seconds: number) {
  const [deadline] = useState(() => Date.now() + seconds * 1000);
  const read = useCallback(() => Math.max(0, Math.ceil((deadline - Date.now()) / 1000)), [deadline]);
  const [left, setLeft] = useState(read);
  useEffect(() => {
    const t = setInterval(() => setLeft(read()), 250);
    return () => clearInterval(t);
  }, [read]);
  return left;
}

function Exam({ hall, me, onRetake }: { hall: Hall; me: Student; onRetake: () => void }) {
  const total = hall.questions.length;
  const [cur, setCur] = useState(1);
  const [answers, setAnswers] = useState<Record<number, Key>>(hall.answers as Record<number, Key>);
  const [marked, setMarked] = useState<Record<number, boolean>>(hall.marked);
  const [visited, setVisited] = useState<Record<number, boolean>>(() => {
    const seen: Record<number, boolean> = { 1: true };
    for (const n of [...Object.keys(hall.answers), ...Object.keys(hall.marked)]) seen[Number(n)] = true;
    return seen;
  });
  const [dialog, setDialog] = useState<"submit" | "leave" | null>(null);
  const [report, setReport] = useState<MockReport | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [trouble, setTrouble] = useState(false);
  const left = useCountdown(hall.secondsLeft);

  /* ── Autosave: the latest choice per question, sent one at a time, retried until it lands ── */
  const pending = useRef(new Map<number, Save>());
  const busy = useRef(false);
  const closed = useRef(false);

  const pump = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      while (pending.current.size && !closed.current) {
        const [n, body] = pending.current.entries().next().value as [number, Save];
        try {
          await api(`/api/sittings/${hall.attemptId}`, { method: "PUT", body: { n, ...body } });
          if (pending.current.get(n) === body) pending.current.delete(n);
          setTrouble(false);
        } catch (e) {
          const status = e instanceof ApiError ? e.status : 0;
          if (status === 409) {
            // Submitted elsewhere, or the clock ran out: the paper is closed.
            closed.current = true;
            pending.current.clear();
            break;
          }
          if (status >= 400 && status < 500 && status !== 401 && status !== 429) {
            pending.current.delete(n);
            toast(errorText(e));
            continue;
          }
          setTrouble(true);
          await sleep(3000);
        }
      }
    } finally {
      busy.current = false;
    }
  }, [hall.attemptId]);

  const save = useCallback((n: number, body: Save) => {
    pending.current.set(n, body);
    void pump();
  }, [pump]);

  // Leaving with answers still unsent gets the browser's "are you sure?".
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current.size && !closed.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  /** Hands the paper in. `auto` is the bell: failures retry quietly every few seconds instead of toasting. */
  const submit = useCallback(async (auto = false) => {
    if (submitting) return;
    setSubmitting(true);
    setDialog(null);
    // Send what's still waiting first (up to ~15 s), then hand the paper in.
    for (let i = 0; i < 75 && pending.current.size && !closed.current; i++) {
      void pump();
      await sleep(200);
    }
    try {
      const r = await api<MockReport>(`/api/sittings/${hall.attemptId}/submit`, { method: "POST" });
      closed.current = true;
      setReport(r);
      window.scrollTo(0, 0);
    } catch (e) {
      if (auto) {
        setTrouble(true);
        await sleep(5000);
      } else {
        toast(`${errorText(e)} Your answers are saved; try submitting again.`);
      }
      setSubmitting(false);
    }
  }, [hall.attemptId, pump, submitting]);

  // The bell: when the clock runs out, the paper goes in as it stands.
  useEffect(() => {
    if (left === 0 && !report && !submitting) void submit(true);
  }, [left, report, submitting, submit]);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDialog(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  if (report) return <Report report={report} onRetake={onRetake} />;
  if (total === 0) return <Problem error={new ApiError(409, "This paper has no questions yet.")} />;

  const hours = Math.floor(left / 3600);
  const mins = Math.floor((left % 3600) / 60);
  const clock = `${two(hours)}:${two(mins)}:${two(left % 60)}`;

  const section = hall.sections.find((s) => cur >= s.from && cur < s.from + s.count) ?? hall.sections[0];
  const q = hall.questions[cur - 1];
  const picked = answers[cur];

  const stateOf = (n: number): CellState => (marked[n] ? "marked" : answers[n] ? "answered" : visited[n] ? "skipped" : "fresh");
  const counts: Record<CellState, number> = { answered: 0, marked: 0, skipped: 0, fresh: 0 };
  for (let n = 1; n <= total; n++) counts[stateOf(n)]++;

  const go = (n: number) => {
    const t = Math.max(1, Math.min(total, n));
    setCur(t);
    setVisited((v) => (v[t] ? v : { ...v, [t]: true }));
  };
  const pick = (k: Key) => {
    if (submitting) return;
    setAnswers((a) => ({ ...a, [cur]: k }));
    save(cur, { pick: k, ...(marked[cur] ? { marked: true } : {}) });
  };
  const clear = () => {
    setAnswers((a) => {
      const next = { ...a };
      delete next[cur];
      return next;
    });
    save(cur, { pick: null });
  };
  const saveNext = () => {
    if (marked[cur]) {
      setMarked((m) => {
        const next = { ...m };
        delete next[cur];
        return next;
      });
      save(cur, { pick: answers[cur] ?? null, marked: false });
    }
    if (cur === total) setDialog("submit");
    else go(cur + 1);
  };
  const markNext = () => {
    setMarked((m) => ({ ...m, [cur]: true }));
    save(cur, { pick: answers[cur] ?? null, marked: true });
    if (cur === total) setDialog("submit");
    else go(cur + 1);
  };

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
              <span className="font-display text-lg leading-[1.1] font-extrabold tracking-[-0.02em]">{hall.title}</span>
              <span className="text-xs font-semibold text-zinc-400">{me.user.name} · {me.profile.district} · marking: +1 right, −{hall.negative} wrong</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex flex-col items-end" role="timer" aria-label={`${hours} hours ${mins} minutes left`}>
              <span className="text-[11px] font-extrabold tracking-[0.14em] text-zinc-400">TIME LEFT</span>
              <span className={`font-display text-[30px] leading-none font-extrabold tracking-[-0.02em] tabular-nums ${left <= 300 ? "text-pink" : "text-lime"}`}>{clock}</span>
            </span>
            <button type="button" onClick={() => setDialog("leave")} className="min-h-12 cursor-pointer rounded-full border-[1.5px] border-zinc-600 px-4 text-sm font-extrabold text-white">
              leave
            </button>
            <button type="button" disabled={submitting} onClick={() => setDialog("submit")} className="min-h-12 cursor-pointer rounded-full bg-pink px-[22px] font-display text-base font-extrabold text-ink disabled:opacity-60">
              {submitting ? "submitting…" : "submit test"}
            </button>
          </div>
        </div>
        {hall.sections.length > 1 && (
          <div role="tablist" aria-label="Sections" className="mx-auto flex max-w-[1360px] flex-wrap gap-2 px-[clamp(16px,3vw,36px)] pb-3">
            {hall.sections.map((s) => {
              const on = s === section;
              let done = 0;
              for (let n = s.from; n < s.from + s.count; n++) if (answers[n]) done++;
              return (
                <button
                  key={s.label}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => go(s.from)}
                  className={`min-h-10 cursor-pointer rounded-full px-4 text-sm font-extrabold ${on ? "bg-lime text-ink" : "border-[1.5px] border-zinc-700 text-white"}`}
                >
                  {s.label} <span className="font-bold opacity-75">· {done}/{s.count}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {trouble && (
        <p role="status" className="bg-pink px-4 py-2 text-center text-sm font-extrabold">
          Can&apos;t reach the server, so your last answers aren&apos;t saved yet. Keep going: they&apos;ll be sent as soon as you&apos;re back online.
        </p>
      )}

      <main className="mx-auto box-border flex w-full max-w-[1360px] flex-1 flex-wrap items-start gap-7 px-[clamp(16px,3vw,36px)] pt-7 pb-10">
        <section className="flex min-w-0 flex-[999_1_620px] flex-col gap-[18px]">
          <div key={cur} className="anim-in flex flex-col gap-5 rounded-[32px] border-[3px] border-ink bg-white p-7 shadow-hard">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="flex items-baseline gap-1">
                <span className="font-serif text-[26px] italic">q</span>
                <span className="font-display text-[40px] leading-none font-extrabold tracking-[-0.05em]">{String(cur).padStart(2, "0")}</span>
                <span className="font-display text-lg font-extrabold">/{total}</span>
              </span>
              <span className="flex flex-wrap gap-2">
                {q.tag && <span className="rounded-full border-2 border-ink bg-cream px-3 py-1 text-xs font-extrabold tracking-[0.06em]">{q.tag}</span>}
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
                    disabled={submitting}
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
              <button type="button" disabled={cur === 1} onClick={() => go(cur - 1)} className="min-h-[52px] cursor-pointer rounded-full border-[2.5px] border-ink bg-white px-5 text-[15px] font-extrabold disabled:cursor-default disabled:opacity-40">← previous</button>
              <button type="button" disabled={!picked || submitting} onClick={clear} className="min-h-[52px] cursor-pointer rounded-full border-[2.5px] border-ink bg-white px-5 text-[15px] font-extrabold disabled:cursor-default disabled:opacity-40">clear answer</button>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" disabled={submitting} onClick={markNext} className="min-h-[52px] cursor-pointer rounded-full border-[2.5px] border-ink bg-lilac px-5 text-[15px] font-extrabold shadow-hard-sm">mark for review &amp; next</button>
              <button type="button" disabled={submitting} onClick={saveNext} className="flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-full bg-ink pr-2 pl-[22px] font-display text-[17px] font-extrabold text-lime shadow-[3px_3px_0_#FF8AD1]">
                {cur === total ? "save & review" : "save & next"}
                <span className="flex size-[38px] items-center justify-center rounded-full bg-lime text-ink">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
              </button>
            </div>
          </div>
          <p className="text-[13px] text-zinc-600">Every answer saves as you pick it. Answers stay hidden until you submit, just like the real exam. Skipping is safer than guessing when unsure.</p>
        </section>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-[28px] border-[3px] border-ink bg-white p-5 shadow-hard">
          <div className="flex items-center gap-3">
            <span className="flex size-[46px] items-center justify-center rounded-full border-[2.5px] border-ink font-display text-xl font-extrabold" style={{ background: me.profile.avatar }}>{initialOf(me.user.name)}</span>
            <span className="flex flex-col">
              <span className="font-extrabold">question palette</span>
              <span className="text-[13px] font-semibold text-zinc-600">tap any number to jump</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[13px] font-bold">
            {STATES.map((st) => (
              <span key={st} className="flex items-center gap-2">
                <span className={`size-[22px] rounded-[7px] border-2 ${CELL_LOOK[st]}`} />
                {st === "skipped" ? "seen, skipped" : st === "fresh" ? "not visited" : st} · {counts[st]}
              </span>
            ))}
          </div>
          {hall.sections.map((s) => (
            <div key={s.label} className="flex flex-col gap-1.5">
              <span className="text-[11px] font-extrabold tracking-[0.12em] text-zinc-600">
                {s.label.toUpperCase()} · {s.from}–{s.from + s.count - 1}
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: s.count }, (_, i) => {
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
                <p className="text-[15px] leading-normal font-semibold">You still have {hours ? `${hours}h ` : ""}{mins}m. Once you submit, answers lock.</p>
              </>
            ) : (
              <p className="text-[15px] leading-normal font-semibold">
                Your answers are saved, but the clock keeps running while you&apos;re away. Come back from Mock Tests before it ends, or the paper is marked as it stands.
              </p>
            )}
            <div className="flex flex-wrap gap-2.5">
              <button type="button" autoFocus onClick={() => setDialog(null)} className={`${BIG_BUTTON} cursor-pointer border-[2.5px] border-ink bg-white`}>keep going</button>
              {dialog === "submit" ? (
                <button type="button" disabled={submitting} onClick={() => void submit()} className={`${BIG_BUTTON} cursor-pointer bg-ink text-lime`}>submit anyway</button>
              ) : (
                <BackLink href="/mock-tests" className={`${BIG_BUTTON} bg-ink text-lime`}>leave test</BackLink>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** A report opened later, from the mock list. */
function SavedReport({ id }: { id: string }) {
  const { data, error } = useApi<MockReport>(`/api/sittings/${encodeURIComponent(id)}`);
  if (error) return <Problem error={error} />;
  if (!data) return LOADING;
  return <Report report={data} />;
}

function Report({ report: r, onRetake }: { report: MockReport; onRetake?: () => void }) {
  const [reviewing, setReviewing] = useState(false);
  const tiles: [string, string | number, string][] = [
    ["RIGHT", r.right, "bg-lime"],
    ["WRONG", r.wrong, "bg-pink"],
    ["NOT ANSWERED", r.skipped, "bg-cream"],
    ["TIME USED", `${Math.floor(r.seconds / 60)}m ${r.seconds % 60}s`, "bg-lilac"],
  ];
  const lost = r.wrong * r.negative;

  return (
    <div className="flex min-h-screen justify-center bg-cream px-4 py-10 text-ink">
      <main className="anim-in flex w-full max-w-[720px] flex-col gap-4 self-start rounded-[32px] border-[3px] border-ink bg-white p-7 shadow-[8px_8px_0_#D4FF3F]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-[48px] leading-none font-extrabold tracking-[-0.05em]">{r.timeUp ? "time's up." : "submitted."}</h1>
            <p className="text-lg font-bold">{r.title}</p>
          </div>
          <Chinu width={80} mood={r.right >= r.total / 2 ? "big" : "sad"} decorative />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-[24px] bg-ink px-6 py-5 text-white">
          <span className="flex flex-col">
            <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-400">SCORE</span>
            <span className="flex items-baseline gap-2">
              <span className="font-display text-[72px] leading-none font-extrabold tracking-[-0.06em] text-lime">{marks(r.score)}</span>
              <span className="font-display text-2xl font-extrabold">/{r.total}</span>
            </span>
            <span className="text-sm font-bold text-zinc-300">+1 for right, −{r.negative} for wrong{lost ? ` · ${marks(lost)} lost to wrong guesses` : ""}</span>
          </span>
          <span className="flex flex-col items-end">
            <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-400">{r.first ? "J&K RANK" : "WOULD PLACE"}</span>
            <span className="font-display text-[44px] leading-none font-extrabold tracking-[-0.04em]">#{r.rank.rank}</span>
            <span className="text-sm font-bold text-zinc-300">{r.first ? `of ${r.rank.of} so far` : `of ${r.rank.of}. ranks count first sittings`}</span>
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {tiles.map(([label, value, bg]) => (
            <div key={label} className={`rounded-[18px] border-2 border-ink p-3 ${bg}`}>
              <span className="block text-xs font-extrabold tracking-[0.1em]">{label}</span>
              <span className="font-display text-[28px] font-extrabold">{value}</span>
            </div>
          ))}
        </div>
        {r.aura > 0 ? (
          <p className="text-[15px] font-extrabold">+{r.aura} aura for this paper.</p>
        ) : !r.first ? (
          <p className="text-[15px] font-bold">Retakes don&apos;t earn aura: only your first sitting of a mock counts for the league.</p>
        ) : null}
        {r.sections.length > 1 && (
          <>
            <h2 className="mt-2 text-xs font-extrabold tracking-[0.14em]">SECTION BY SECTION</h2>
            {r.sections.map((s) => (
              <div key={s.label} className="flex items-center gap-3">
                <span className="w-[140px] text-sm font-bold">{s.label}</span>
                <span className="block h-4 flex-1 overflow-hidden rounded-full border-2 border-ink" aria-hidden="true">
                  <span className="block h-full bg-lime" style={{ width: `${s.of ? (s.right / s.of) * 100 : 0}%` }} />
                </span>
                <span className="w-12 text-right font-display text-lg font-extrabold">{s.right}/{s.of}</span>
              </div>
            ))}
          </>
        )}
        <button type="button" aria-expanded={reviewing} onClick={() => setReviewing(!reviewing)} className="min-h-14 cursor-pointer rounded-full border-[2.5px] border-ink bg-lilac px-5 font-display text-[17px] font-extrabold">
          {reviewing ? "hide the review" : "review all answers"}
        </button>
        {reviewing && (
          <ol className="flex flex-col gap-2.5">
            {r.rows.map((row) => (
              <li key={row.n} className="flex flex-col gap-1.5 rounded-[20px] border-2 border-ink px-4 py-3">
                <span className="text-xs font-extrabold tracking-[0.08em] text-zinc-600">Q{row.n}{row.tag ? ` · ${row.tag}` : ""}</span>
                <span className="font-display text-lg leading-[1.2] font-extrabold">{row.q}</span>
                <span className="flex flex-wrap gap-2 text-sm font-bold">
                  <span className={`rounded-full border-2 border-ink px-3 py-1 ${row.status === "skip" ? "bg-cream" : row.status === "ok" ? "bg-lime" : "bg-pink line-through"}`}>
                    you: {row.yours ?? "not answered"}
                  </span>
                  {row.status !== "ok" && row.answer && <span className="rounded-full border-2 border-ink bg-lime px-3 py-1">answer: {row.answer}</span>}
                </span>
                {row.why && <span className="text-sm leading-normal">{row.why}</span>}
              </li>
            ))}
          </ol>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Link href="/mock-tests" className={`${BIG_BUTTON} bg-ink text-lime`}>back to mock tests</Link>
          {onRetake ? (
            <button type="button" onClick={onRetake} className={`${BIG_BUTTON} cursor-pointer border-[2.5px] border-ink`}>take it again</button>
          ) : (
            <Link href={`/exam?id=${encodeURIComponent(r.mockId)}`} className={`${BIG_BUTTON} border-[2.5px] border-ink`}>take it again</Link>
          )}
          <Link href="/dashboard" className={`${BIG_BUTTON} border-[2.5px] border-ink`}>go to dashboard</Link>
        </div>
      </main>
    </div>
  );
}
