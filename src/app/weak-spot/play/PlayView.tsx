"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Gate from "@/components/Gate";
import { AppNav, SiteFooter } from "@/components/site";
import { toast } from "@/components/toast";
import { ArrowCircle, Chinu, Logo } from "@/components/ui";
import { bestNote } from "@/data/notes-index";
import {
  HEATS, MAX_QS, SUBJECTS,
  builderHref, configFromQuery, heatLabel, minutesFor, playHref,
  type Heat, type Key, type MockConfig, type Subject,
} from "@/data/weakspot";
import { api, ApiError, errorText, useApi } from "@/lib/api";
import { WithQuery } from "@/lib/query";
import type { WeakReport, WeakSpot } from "@/lib/types";
import { useBookmarks, useReports } from "@/lib/user";

type Waiting = Extract<WeakSpot, { finished: false; begun: false }>;
type Running = Extract<WeakSpot, { finished: false; begun: true }>;
type ServerConfig = Running["config"];
type Revealed = Record<number, { correct: Key; why: string }>;

const KEYS: Key[] = ["a", "b", "c", "d"];
const two = (n: number) => String(n).padStart(2, "0");
const clock = (s: number) => `${two(Math.floor(s / 60))}:${two(s % 60)}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const marks = (n: number) => String(Math.round(n * 100) / 100);
const asSubject = (s?: string): Subject => (SUBJECTS.some(([id]) => id === s) ? (s as Subject) : "auto");
const asHeat = (h?: string): Heat => (HEATS.some((x) => x.id === h) ? (h as Heat) : "exam");
/** The settings a mock was cooked with, as builder and play links use them. */
const cfgOf = (topic: string, c: ServerConfig, n: number): MockConfig => ({
  topic, subject: asSubject(c.subject), n, heat: asHeat(c.heat), neg: c.neg ?? true, reveal: c.reveal === "each" ? "each" : "end",
});

export default function PlayView() {
  return (
    <Gate fallback={<div className="min-h-screen bg-[#07070A]" aria-busy="true" />}>
      {() => (
        <WithQuery>
          {(q) => {
            const id = q.get("id");
            if (id) return <Saved key={id} id={id} />;
            const cfg = configFromQuery(q);
            // A new config (run it back, turn up the heat) cooks a fresh mock.
            return <Cook key={JSON.stringify(cfg)} cfg={cfg} />;
          }}
        </WithQuery>
      )}
    </Gate>
  );
}

/* ── Screens for when there's nothing to play ─────────────────────── */

function Problem({ title, text, href, label }: { title: string; text: string; href: string; label: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#07070A] px-4 text-center text-white">
      <Chinu width={110} fill="#FF6A2B" outline="#FFFFFF" mood="confused" decorative />
      <h1 className="font-display text-[clamp(48px,7vw,96px)] leading-[0.9] font-extrabold tracking-[-0.06em]">{title}</h1>
      <p className="max-w-[460px] text-lg text-zinc-300">{text}</p>
      <Link href={href} className="flex min-h-14 items-center gap-3 rounded-full bg-lime pr-2 pl-6 font-display text-xl font-extrabold text-ink">
        {label} <ArrowCircle size={42} bg="#0B0B0F" color="#D4FF3F" icon="right" />
      </Link>
    </div>
  );
}

/* ── Cooking: the server picks and writes the questions ───────────── */

function Cook({ cfg }: { cfg: MockConfig }) {
  const router = useRouter();
  const [error, setError] = useState<{ text: string; code?: string } | null>(null);
  const [done, setDone] = useState(false);
  const started = useRef(false);
  const alive = useRef(true);
  const topic = cfg.topic.trim();

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    // Once per visit, even when React runs effects twice in development.
    if (!topic || started.current) return;
    started.current = true;
    api<Waiting>("/api/weak-spot", { body: { ...cfg, topic } })
      .then((v) => {
        if (!alive.current) return;
        setDone(true);
        // The address now points at this mock, so a refresh carries on instead of cooking again.
        setTimeout(() => alive.current && router.replace(`/weak-spot/play?id=${v.id}`), 450);
      })
      .catch((e) => alive.current && setError({ text: errorText(e), code: e instanceof ApiError ? e.code : undefined }));
  }, [cfg, topic, router]);

  if (!topic) return <Problem title="no topic, no mock." text="Tell us where it hurts first, then we'll cook." href="/weak-spot" label="pick a topic" />;
  if (error) {
    return <Problem title={error.code === "empty" ? "not enough on that yet." : "that didn't cook."} text={error.text} href={builderHref(cfg)} label="back to the builder" />;
  }
  return <Kitchen cfg={cfg} done={done} />;
}

function Kitchen({ cfg, done }: { cfg: MockConfig; done: boolean }) {
  const [crawl, setCrawl] = useState(0);
  const mins = minutesFor(cfg.n);

  // Fresh AI questions can take a while, so the bar slows down near the end and waits for the server.
  useEffect(() => {
    if (done) return;
    const t = setInterval(() => setCrawl((x) => (x < 30 ? x + 2 : x < 80 ? x + 0.6 : x < 94 ? x + 0.12 : x)), 100);
    return () => clearInterval(t);
  }, [done]);

  const p = done ? 100 : Math.round(crawl);
  const steps: [from: number, to: number, label: string][] = [
    [0, 15, "reading your weak spot"],
    [15, 30, "pulling JKSSB-style patterns"],
    [30, 80, `cooking ${cfg.n} questions`],
    [80, 100, "checking every answer"],
  ];
  const dash = 754 - (754 * p) / 100;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#07070A] text-white">
      <span aria-hidden="true" className="pointer-events-none absolute bottom-[-60px] left-[-2%] font-display text-[clamp(180px,24vw,380px)] leading-[0.8] font-extrabold tracking-[-0.08em] whitespace-nowrap text-transparent [-webkit-text-stroke:2px_#1F1F26]">
        COOKING
      </span>

      <nav aria-label="Mock" className="page-wrap relative flex w-full items-center justify-between gap-4 py-[18px]">
        <Logo size={24} />
        <Link href={builderHref(cfg)} className="flex min-h-11 items-center rounded-full border-2 border-zinc-700 px-[18px] text-sm font-extrabold text-zinc-300 hover:border-white">
          ✕ back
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
              <Chinu width={96} fill={done ? "#D4FF3F" : "#FF6A2B"} outline="#FFFFFF" mood={done ? "big" : "small"} decorative className="anim-float" />
              <span className="font-display text-[54px] leading-none font-extrabold tracking-[-0.05em] tabular-nums">{p}%</span>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          <h1 className="flex flex-col">
            <span className="font-serif text-[clamp(44px,4.6vw,68px)] leading-[0.95] font-normal text-orange italic">cooking</span>
            <span className="font-display text-[clamp(64px,8vw,124px)] leading-[0.82] font-extrabold tracking-[-0.07em]">
              your mock<span className="anim-blink text-lime">_</span>
            </span>
          </h1>
          <span className="-rotate-[1.5deg] self-start rounded-2xl bg-lime px-4 py-2.5 font-display text-[22px] font-extrabold tracking-[-0.02em] break-words text-ink">&ldquo;{cfg.topic.trim()}&rdquo;</span>
          <ol className="flex max-w-[620px] flex-col gap-2.5">
            {steps.map(([from, to, label]) => {
              const st = p >= to ? "done" : p >= from ? "now" : "todo";
              return (
                <li key={label} className={`flex min-h-[52px] items-center gap-3.5 rounded-[18px] py-1.5 pr-4 pl-2 text-[17px] font-bold ${st === "now" ? "bg-white text-ink" : st === "done" ? "bg-[#15151B]" : "border-2 border-dashed border-zinc-800 text-zinc-500"}`}>
                  <span className={`flex size-9 flex-none items-center justify-center rounded-full font-extrabold ${st === "done" ? "bg-lime text-ink" : st === "now" ? "bg-orange text-ink" : "border-2 border-zinc-700"}`} aria-hidden="true">
                    {st === "done" ? "✓" : st === "now" ? "…" : ""}
                  </span>
                  <span className="flex-1">{label}<span className="sr-only">{st === "done" ? ", done" : st === "now" ? ", in progress" : ""}</span></span>
                </li>
              );
            })}
          </ol>
          <p className="max-w-[620px] text-sm font-semibold text-zinc-400">The clock doesn&apos;t start until you press start. Fresh questions can take up to a minute.</p>
          <div className="flex max-w-[620px] flex-col gap-1 rounded-[22px] border-[2.5px] border-dashed border-zinc-700 px-[18px] py-4">
            <span className="text-xs font-extrabold tracking-[0.14em] text-pink">WHILE YOU WAIT</span>
            <span className="text-[17px] leading-normal font-semibold text-zinc-200">Gulab Singh was made Raja of Jammu by Maharaja Ranjit Singh in 1822, 24 years before the Treaty of Amritsar.</span>
          </div>
          <span className="sr-only" aria-live="polite">{done ? `Served. ${mins} minutes on the clock once you start.` : ""}</span>
        </div>
      </main>
    </div>
  );
}

/* ── A saved mock: waiting, running, or marked ────────────────────── */

function Saved({ id }: { id: string }) {
  const { data, error, mutate } = useApi<WeakSpot>(`/api/weak-spot/${encodeURIComponent(id)}`);
  if (error) {
    return error.status === 404
      ? <Problem title="mock not found." text="It may have been thrown away: cooked mocks nobody starts within a day are cleared." href="/weak-spot" label="cook a new one" />
      : <Problem title="that didn't load." text={errorText(error)} href="/weak-spot" label="back to the builder" />;
  }
  if (!data) return <div className="min-h-screen bg-[#07070A]" aria-busy="true" />;
  if (data.finished) return <Report report={data.report} />;
  if (!data.begun) return <Ready view={data} onBegun={(v) => void mutate(v, { revalidate: false })} />;
  return <Test view={data} onMarked={(report) => void mutate({ finished: true, report }, { revalidate: false })} />;
}

function Ready({ view, onBegun }: { view: Waiting; onBegun: (v: WeakSpot) => void }) {
  const [busy, setBusy] = useState(false);
  const cfg = cfgOf(view.topic, view.config, view.n);
  const mins = Math.round(view.durationSec / 60);

  async function begin() {
    if (busy) return;
    setBusy(true);
    try {
      onBegun(await api<WeakSpot>(`/api/weak-spot/${view.id}/begin`, { method: "POST" }));
    } catch (e) {
      toast(errorText(e));
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#07070A] text-white">
      <span aria-hidden="true" className="pointer-events-none absolute bottom-[-60px] left-[-2%] font-display text-[clamp(180px,24vw,380px)] leading-[0.8] font-extrabold tracking-[-0.08em] whitespace-nowrap text-transparent [-webkit-text-stroke:2px_#1F1F26]">
        SERVED
      </span>
      <nav aria-label="Mock" className="page-wrap relative flex w-full items-center justify-between gap-4 py-[18px]">
        <Logo size={24} />
        <Link href={builderHref(cfg)} className="flex min-h-11 items-center rounded-full border-2 border-zinc-700 px-[18px] text-sm font-extrabold text-zinc-300 hover:border-white">✕ back</Link>
      </nav>
      <main className="page-wrap relative flex w-full flex-1 flex-wrap items-center gap-12 pt-6 pb-20">
        <div className="flex flex-[1_1_300px] justify-center">
          <Chinu width={160} fill="#D4FF3F" outline="#FFFFFF" mood="big" decorative className="anim-float" />
        </div>
        <div className="anim-in flex min-w-0 flex-[999_1_560px] flex-col gap-[22px]">
          <h1 className="flex flex-col">
            <span className="font-serif text-[clamp(44px,4.6vw,68px)] leading-[0.95] font-normal text-lime italic">it&rsquo;s served.</span>
            <span className="font-display text-[clamp(64px,8vw,124px)] leading-[0.82] font-extrabold tracking-[-0.07em]">{view.n} Qs</span>
          </h1>
          <div className="flex flex-wrap gap-2 text-[15px] font-extrabold text-ink">
            <span className="rounded-full bg-lime px-3.5 py-2 break-words">{view.topic}</span>
            <span className="rounded-full bg-white px-3.5 py-2">{mins}:00 on the clock</span>
            <span className="rounded-full bg-orange px-3.5 py-2">{heatLabel(cfg.heat)}</span>
            <span className="rounded-full bg-lilac px-3.5 py-2">{view.negative ? `−${view.negative} per wrong` : "no negative marking"}</span>
          </div>
          <ul className="flex max-w-[620px] flex-col gap-2.5 text-[17px] font-semibold text-zinc-200">
            <li className="flex gap-3"><span className="font-extrabold text-lime">01</span>The clock starts when you hit start. It doesn&rsquo;t pause, not even for chai, and it keeps running if you leave.</li>
            <li className="flex gap-3"><span className="font-extrabold text-lime">02</span>Every answer is saved as you go. When the clock hits zero, it&rsquo;s marked as it stands.</li>
            <li className="flex gap-3"><span className="font-extrabold text-lime">03</span>{cfg.reveal === "end" ? "Answers and the why behind each one show up at the end." : "Learn mode: you see the answer and the why right after each question. Your first pick counts."}</li>
          </ul>
          {view.notice && <p className="max-w-[620px] rounded-2xl border-2 border-dashed border-zinc-600 px-4 py-3 text-sm leading-normal font-semibold text-zinc-300">{view.notice}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" autoFocus disabled={busy} onClick={() => void begin()} className="flex min-h-[66px] cursor-pointer items-center gap-3.5 rounded-full bg-lime pr-2 pl-[26px] font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink shadow-[4px_4px_0_#FF8AD1] disabled:opacity-60">
              {busy ? "starting…" : "start the clock"} <ArrowCircle size={50} bg="#0B0B0F" color="#D4FF3F" icon="right" />
            </button>
            <Link href={builderHref(cfg)} className="flex min-h-14 items-center rounded-full border-[2.5px] border-white px-[22px] text-base font-extrabold">change something</Link>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ── Timed test ───────────────────────────────────────────────────── */

function Test({ view, onMarked }: { view: Running; onMarked: (r: WeakReport) => void }) {
  const qs = view.questions;
  const total = view.durationSec;
  const learn = view.config.reveal === "each";
  const [endsAt] = useState(() => Date.now() + (view.secondsLeft ?? 0) * 1000);
  const [left, setLeft] = useState(view.secondsLeft ?? 0);
  const [cur, setCur] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Key>>(() => Object.fromEntries(Object.entries(view.answers).map(([k, v]) => [Number(k), v as Key])));
  const [revealed, setRevealed] = useState<Revealed>(() => Object.fromEntries(Object.entries(view.revealed).map(([k, v]) => [Number(k), v as Revealed[number]])));
  const [seen, setSeen] = useState<Record<number, boolean>>(() => {
    const s: Record<number, boolean> = { 0: true };
    for (const k of Object.keys(view.answers)) s[Number(k)] = true;
    return s;
  });
  const [checking, setChecking] = useState<number | null>(null);
  const [dialog, setDialog] = useState(false);
  const [trouble, setTrouble] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [report, setReport] = useState<WeakReport | null>(null);
  const { isSaved, setSaved } = useBookmarks();
  const { isReported, setReported } = useReports();

  // Count down from a fixed end time, so a sleeping tab still loses the right amount of time.
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))), 250);
    return () => clearInterval(t);
  }, [endsAt]);
  const timeUp = left === 0;

  /* ── Exam mode autosave: the latest pick per question, sent one at a time, retried until it lands ── */
  const pending = useRef(new Map<number, Key>());
  const busy = useRef(false);
  const closed = useRef(false);

  const pump = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      while (pending.current.size && !closed.current) {
        const [idx, pick] = pending.current.entries().next().value as [number, Key];
        try {
          await api(`/api/weak-spot/${view.id}`, { method: "PUT", body: { idx, pick } });
          if (pending.current.get(idx) === pick) pending.current.delete(idx);
          setTrouble(false);
        } catch (e) {
          const status = e instanceof ApiError ? e.status : 0;
          if (status === 409) {
            // Submitted elsewhere, or the clock ran out: nothing more can be saved.
            closed.current = true;
            pending.current.clear();
            break;
          }
          if (status >= 400 && status < 500 && status !== 401 && status !== 429) {
            pending.current.delete(idx);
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
  }, [view.id]);

  // Leaving with answers still unsent gets the browser's "are you sure?".
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current.size && !closed.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  /** Hands the mock in. `auto` is the clock running out: failures retry quietly instead of toasting. */
  const submit = useCallback(async (auto = false) => {
    if (submitting || report) return;
    setSubmitting(true);
    setDialog(false);
    for (let i = 0; i < 75 && pending.current.size && !closed.current; i++) {
      void pump();
      await sleep(200);
    }
    try {
      const r = await api<WeakReport>(`/api/weak-spot/${view.id}/submit`, { method: "POST" });
      closed.current = true;
      setReport(r);
      if (!auto) {
        onMarked(r);
        window.scrollTo(0, 0);
      }
    } catch (e) {
      if (auto) {
        setTrouble(true);
        await sleep(5000);
      } else {
        toast(`${errorText(e)} Your answers are saved; try submitting again.`);
      }
      setSubmitting(false);
    }
  }, [onMarked, pump, report, submitting, view.id]);

  // When the clock runs out, the mock goes in as it stands.
  useEffect(() => {
    if (timeUp && !report && !submitting) void submit(true);
  }, [timeUp, report, submitting, submit]);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDialog(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  const q = qs[cur];
  const picked = answers[cur];
  const shown = revealed[cur];
  const saved = isSaved(q.id);
  const flagged = isReported(q.id);
  const locked = learn && (!!shown || checking === cur);
  const answeredCount = Object.keys(answers).length;
  const hurry = !timeUp && left < Math.min(120, total * 0.2);
  const go = (i: number) => {
    const t = Math.max(0, Math.min(qs.length - 1, i));
    setCur(t);
    setSeen((s) => ({ ...s, [t]: true }));
  };

  async function pick(k: Key) {
    if (timeUp || closed.current) return;
    if (!learn) {
      setAnswers((a) => ({ ...a, [cur]: k }));
      pending.current.set(cur, k);
      void pump();
      return;
    }
    // Learn mode: the first pick is final and comes back with the answer.
    if (locked || answers[cur]) return;
    const idx = cur;
    setChecking(idx);
    setAnswers((a) => ({ ...a, [idx]: k }));
    try {
      const r = await api<{ correct: Key; why: string }>(`/api/weak-spot/${view.id}`, { method: "PUT", body: { idx, pick: k } });
      setRevealed((x) => ({ ...x, [idx]: r }));
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && e.code === "answered") {
        // Answered from another tab: show what the server has.
        const fresh = await api<WeakSpot>(`/api/weak-spot/${view.id}`).catch(() => null);
        if (fresh && !fresh.finished && fresh.begun) {
          setAnswers((a) => ({ ...a, [idx]: fresh.answers[idx] as Key }));
          if (fresh.revealed[idx]) setRevealed((x) => ({ ...x, [idx]: fresh.revealed[idx] as Revealed[number] }));
        }
      } else {
        setAnswers((a) => {
          const next = { ...a };
          delete next[idx];
          return next;
        });
        toast(e instanceof ApiError && e.status === 409 ? errorText(e) : "That answer didn't reach us. Tap it again.");
      }
    } finally {
      setChecking(null);
    }
  }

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
              <span className="truncate font-display text-[19px] leading-[1.15] font-extrabold tracking-[-0.02em]">{view.topic}</span>
              <span className="text-xs font-semibold text-zinc-400">{qs.length} Qs · {heatLabel(asHeat(view.config.heat))} · {view.negative ? `−${view.negative} per wrong` : "no negative marking"}</span>
            </span>
          </div>
          <div className="flex items-center gap-3.5">
            <svg width="58" height="58" viewBox="0 0 66 66" aria-hidden="true">
              <circle cx="33" cy="33" r="28" fill="none" stroke="#27272A" strokeWidth="7" />
              <circle cx="33" cy="33" r="28" fill="none" stroke={hurry ? "#FF6A2B" : "#D4FF3F"} strokeWidth="7" strokeLinecap="round" strokeDasharray="176" strokeDashoffset={176 - (176 * left) / Math.max(1, total)} transform="rotate(-90 33 33)" />
            </svg>
            <span className="flex flex-col">
              <span className="text-[11px] font-extrabold tracking-[0.14em] text-zinc-400">TIME LEFT · OF {clock(total)}</span>
              <span role="timer" aria-label={`${Math.floor(left / 60)} minutes ${left % 60} seconds left`} className={`inline-block font-display text-[34px] leading-none font-extrabold tracking-[-0.02em] tabular-nums ${hurry ? "anim-pulse text-orange" : "text-lime"}`}>
                {clock(left)}
              </span>
            </span>
            <button type="button" disabled={submitting} onClick={() => setDialog(true)} className="min-h-12 cursor-pointer rounded-full bg-pink px-[22px] font-display text-base font-extrabold text-ink disabled:opacity-60">
              {submitting ? "marking…" : "submit"}
            </button>
          </div>
        </div>
        <div className="page-wrap flex gap-1 pb-3.5" aria-hidden="true">
          {qs.map((_, i) => (
            <span key={i} className={`h-2 flex-1 rounded ${answers[i] ? "bg-lime" : i === cur ? "bg-white" : "bg-zinc-800"}`} />
          ))}
        </div>
      </header>

      {trouble && (
        <div role="status" className="border-b-[3px] border-ink bg-mango px-4 py-2.5 text-center text-[15px] font-extrabold">
          the connection dropped. your picks are kept here and sent as soon as it&apos;s back.
        </div>
      )}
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
                {q.tag && <span className="rounded-full border-2 border-ink bg-orange px-3 py-1 text-xs font-extrabold tracking-[0.06em]">{q.tag}</span>}
                <button type="button" aria-label={saved ? "Remove from saved" : "Save this question"} aria-pressed={saved} onClick={() => void setSaved(q.id, !saved)} className="flex size-11 cursor-pointer items-center justify-center">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill={saved ? "#0B0B0F" : "none"} stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
                </button>
              </span>
            </div>
            <h1 className="font-display text-[clamp(26px,2.8vw,40px)] leading-[1.12] font-extrabold tracking-[-0.03em]">{q.text}</h1>
            <div role="radiogroup" aria-label="Answer options" className="flex flex-col gap-2.5">
              {q.opts.map((text, i) => {
                const k = KEYS[i];
                const on = picked === k;
                const showRight = !!shown && k === shown.correct;
                const showWrong = !!shown && on && k !== shown.correct;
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
                    aria-disabled={locked || timeUp || undefined}
                    onClick={() => void pick(k)}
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
            {learn && checking === cur && <p role="status" className="text-sm font-bold text-zinc-600">checking…</p>}
            {shown && (
              <div role="status" className="anim-in flex flex-col gap-1 rounded-[20px] bg-ink px-[18px] py-4 text-white">
                <span className={`font-display text-2xl font-extrabold ${picked === shown.correct ? "text-lime" : "text-orange"}`}>{picked === shown.correct ? "nailed it." : "not quite."}</span>
                {shown.why && <span className="text-[15px] leading-normal text-zinc-300">{shown.why}</span>}
              </div>
            )}
            <button
              type="button"
              aria-pressed={flagged}
              onClick={() => void setReported(q.id, !flagged)}
              className="cursor-pointer self-start py-2.5 text-left text-sm font-bold text-zinc-600 underline underline-offset-[3px]"
            >
              {flagged ? "reported ✓ we'll check it. tap to take it back" : "something off with this question? report it"}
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
              {answeredCount} answered · {qs.length - answeredCount} not answered. Unanswered ones score zero{view.negative ? ", no minus" : ""}.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" autoFocus onClick={() => setDialog(false)} className="min-h-[54px] cursor-pointer rounded-full border-[2.5px] border-ink bg-white px-[22px] text-base font-extrabold">keep going</button>
              <button type="button" onClick={() => void submit(false)} className="min-h-[54px] cursor-pointer rounded-full bg-ink px-6 font-display text-[17px] font-extrabold text-lime">submit &amp; see report</button>
            </div>
          </div>
        </div>
      )}

      {timeUp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink px-4 text-white">
          <div role="alertdialog" aria-modal="true" aria-labelledby="ws-up" aria-describedby="ws-up-desc" className="flex flex-col items-center gap-[18px] text-center">
            <h2 id="ws-up" className="anim-shake font-display text-[clamp(96px,14vw,220px)] leading-[0.8] font-extrabold tracking-[-0.08em] text-orange">time&rsquo;s up.</h2>
            <p id="ws-up-desc" className="font-serif text-[clamp(24px,3vw,34px)] italic">pens down. you answered {answeredCount} of {qs.length}.</p>
            <p className="text-[15px] font-semibold text-zinc-400" aria-live="polite">
              {report ? "Marked. Your report is ready." : trouble ? "Waiting for the connection to mark it. Your answers are saved." : "Marking what you had…"}
            </p>
            <button
              type="button"
              autoFocus
              disabled={!report}
              onClick={() => report && onMarked(report)}
              className="flex min-h-16 cursor-pointer items-center gap-3.5 rounded-full bg-lime pr-2 pl-[26px] font-display text-[21px] font-extrabold text-ink shadow-[4px_4px_0_#FF8AD1] disabled:cursor-wait disabled:opacity-60"
            >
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

function Report({ report: r }: { report: WeakReport }) {
  const cfg = cfgOf(r.topic, r.config, r.total);
  const counts = { right: r.right, wrong: r.wrong, skipped: r.skipped };
  const pct = r.total ? Math.round((r.right / r.total) * 100) : 0;
  const [filter, setFilter] = useState<Filter>(r.wrong ? "wrong" : "all");
  const partRows = r.parts.map((p) => ({ ...p, pct: p.of ? p.got / p.of : 0 }));
  const weakest = partRows[0];
  const verdict = pct >= 80 ? ["topic", "farmed."] : pct >= 60 ? ["glow-up", "loading."] : pct >= 40 ? ["getting", "there."] : ["okay that", "hurt."];
  const nextHeat = cfg.heat === "warm" ? "exam" : cfg.heat === "exam" ? "brutal" : null;
  const longer = Math.min(MAX_QS, r.total + 10);
  const note = cfg.subject === "ca" ? null : bestNote(r.topic, cfg.subject === "auto" ? undefined : cfg.subject);
  const notesHref = note?.href ?? (cfg.subject === "static" ? "/static-gk" : cfg.subject === "ca" ? "/current-affairs" : "/jk-gk");
  const usedPerQ = r.total ? Math.round(r.seconds / r.total) : 0;
  const shown = r.rows.filter((x) => filter === "all" || x.status === filter);
  const hasExtra = r.rows.some((x) => x.extra);

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <div className="bg-ink">
        <AppNav />
      </div>

      <header className="border-b-[3px] border-ink bg-lime">
        <div className="page-wrap flex flex-wrap items-end justify-between gap-8 pt-9 pb-[52px]">
          <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-3.5">
            <span className="self-start rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-extrabold tracking-[0.1em] break-words text-lime">WEAK SPOT REPORT · {r.topic.toUpperCase()}</span>
            <h1 className="flex flex-col">
              <span className="font-serif text-[clamp(44px,5vw,74px)] leading-[0.95] font-normal italic">{verdict[0]}</span>
              <span className="font-display text-[clamp(88px,12.5vw,196px)] leading-[0.8] font-extrabold tracking-[-0.075em]">{verdict[1]}</span>
            </h1>
            <p className="max-w-[540px] text-[19px] leading-normal font-semibold">
              {r.timeUp ? "The clock ran out, so we marked what you had. " : ""}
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
                <span className="font-display text-[104px] leading-[0.85] font-extrabold tracking-[-0.07em] text-lime">{r.right}</span>
                <span className="font-display text-4xl font-extrabold">/{r.total}</span>
              </span>
              <span className="text-sm font-bold text-zinc-300">{r.negative ? `${marks(r.score)} after −${r.negative} marking` : "no negative marking"}</span>
            </div>
            <Chinu width={100} fill="#FF8AD1" mood={pct >= 60 ? "big" : "sad"} className="anim-wiggle" />
          </div>
        </div>
      </header>

      <section aria-label="Summary" className="page-wrap grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4 pt-10">
        {r.before !== null ? (
          <div className="flex flex-col gap-1 rounded-[28px] border-[3px] border-ink bg-white p-5 shadow-hard-sm">
            <span className="text-xs font-extrabold tracking-[0.12em]">THIS TOPIC, LAST TIME → NOW</span>
            <span className="flex flex-wrap items-baseline gap-x-2 font-display font-extrabold tracking-[-0.05em]">
              <span className="text-[34px] text-zinc-500 line-through decoration-[3px]">{r.before}%</span>
              <span className="text-2xl" aria-label="to">→</span>
              <span className="text-[48px] leading-[1.05]">{pct}%</span>
            </span>
            <span className={`self-start rounded-full border-2 border-ink px-2.5 py-0.5 text-[13px] font-extrabold ${pct >= r.before ? "bg-lime" : "bg-orange"}`}>
              {pct >= r.before ? `+${pct - r.before}` : `−${r.before - pct}`} points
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
          <span className="font-display text-[56px] leading-[1.05] font-extrabold tracking-[-0.05em]">{clock(r.seconds)}</span>
          <span className="text-sm font-bold">of {minutesFor(r.total)}:00 · about {usedPerQ}s per question</span>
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
          <span className="font-display text-[56px] leading-[1.05] font-extrabold tracking-[-0.05em] text-pink">+{r.aura}</span>
          <span className="text-sm font-bold text-zinc-300">5 for every mark you scored{r.negative ? ", after negative marking" : ""}.</span>
        </div>
      </section>

      <section aria-labelledby="ws-soft" className="page-wrap flex flex-wrap items-start gap-7 pt-14">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-[18px]">
          <h2 id="ws-soft" className="font-display text-[clamp(40px,4.6vw,64px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
            where it&rsquo;s still <span className="font-serif font-normal tracking-[-0.01em] italic">soft</span>
          </h2>
          <p className="text-base font-semibold text-zinc-700">
            We broke your topic into smaller pieces. The lower the bar, the more it needs you.
            {hasExtra ? " Questions from nearby topics aren't counted here." : ""}
          </p>
          {partRows.length === 0 && (
            <p className="rounded-[22px] border-[2.5px] border-dashed border-ink bg-white px-5 py-5 font-serif text-2xl italic">no breakdown this time: every question came from nearby topics.</p>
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
            <Link href={playHref({ ...cfg, topic: `${r.topic}: ${weakest.label}`.slice(0, 120), n: 10, heat: "warm" })} className="flex flex-col gap-1.5 rounded-[26px] border-[3px] border-ink bg-orange px-5 py-[18px] shadow-hard">
              <span className="text-xs font-extrabold tracking-[0.12em]">RECOMMENDED</span>
              <span className="font-display text-[26px] leading-[1.05] font-extrabold tracking-[-0.03em]">run it back on {weakest.label}</span>
              <span className="text-sm font-bold">10 Qs · 10:00 · warm-up</span>
            </Link>
          )}
          {nextHeat ? (
            <Link href={playHref({ ...cfg, heat: nextHeat })} className="flex rotate-[0.8deg] flex-col gap-1.5 rounded-[26px] border-[3px] border-ink bg-white px-5 py-[18px]">
              <span className="font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em]">turn up the heat</span>
              <span className="text-sm font-bold">Same topic, {heatLabel(nextHeat)} · {r.total} Qs · {minutesFor(r.total)}:00</span>
            </Link>
          ) : (
            <Link href={playHref({ ...cfg, n: longer })} className="flex rotate-[0.8deg] flex-col gap-1.5 rounded-[26px] border-[3px] border-ink bg-white px-5 py-[18px]">
              <span className="font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em]">go longer</span>
              <span className="text-sm font-bold">Same topic, brutal · {longer} Qs · {minutesFor(longer)}:00</span>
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
                {f} · {f === "all" ? r.total : counts[f]}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 && <p className="rounded-[24px] border-[2.5px] border-dashed border-ink bg-white px-5 py-6 text-center font-serif text-2xl italic">nothing here. clean sheet.</p>}
        <ul className="flex flex-col gap-3">
          {shown.map((x) => (
            <li key={x.idx} className="flex flex-col gap-2.5 rounded-[24px] border-[2.5px] border-ink bg-white px-5 py-[18px]">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-display text-xl font-extrabold">Q{x.idx + 1}</span>
                <span className={`rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold tracking-[0.06em] ${x.status === "right" ? "bg-lime" : x.status === "wrong" ? "bg-orange" : "bg-zinc-200"}`}>
                  {x.status === "right" ? "nailed it" : x.status === "wrong" ? "missed" : "skipped"}
                </span>
                <span className="text-xs font-bold tracking-[0.06em] text-zinc-600">{x.tag}{x.extra ? " · NEARBY TOPIC" : ""}</span>
              </div>
              <h3 className="font-display text-[22px] leading-[1.2] font-extrabold tracking-[-0.02em]">{x.text}</h3>
              <div className="flex flex-wrap gap-2 text-[15px] font-bold">
                <span className={`rounded-xl border-2 border-ink px-3 py-1.5 ${x.status === "wrong" ? "bg-[#FFD3C2] line-through" : x.status === "right" ? "bg-lime" : "bg-cream"}`}>
                  you: {x.yourText ?? "skipped"}
                </span>
                {x.status !== "right" && <span className="rounded-xl border-2 border-ink bg-lime px-3 py-1.5">answer: {x.answer}</span>}
              </div>
              {x.why && <p className="text-[15px] leading-[1.55] font-medium text-zinc-700">{x.why}</p>}
            </li>
          ))}
        </ul>
        {r.notice && <p className="text-[13px] text-zinc-600">{r.notice}</p>}
      </section>

      <SiteFooter />
    </div>
  );
}
