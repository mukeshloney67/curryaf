"use client";

import Link from "next/link";
import { useState } from "react";
import Gate from "@/components/Gate";
import { AppNav, SiteFooter } from "@/components/site";
import { ArrowCircle, Chinu, Marquee } from "@/components/ui";
import {
  HEATS, MAX_QS, MIN_QS, QUICK_PICKS, SUBJECTS, TIME_TIERS, TOPIC_IDEAS,
  configFromQuery, heatLabel, minutesFor, playHref, subjectLabel,
  type Heat, type MockConfig, type Subject,
} from "@/data/weakspot";
import { useApi } from "@/lib/api";
import { WithQuery } from "@/lib/query";
import type { WeakBuilder } from "@/lib/types";

const CHIP = "flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full border-[2.5px] border-ink px-4 text-[15px] font-extrabold";
const chipOn = (on: boolean, off: string) => (on ? "-rotate-2 bg-ink text-white" : `${off} text-ink`);
const CARD = "flex flex-col gap-5 rounded-[32px] border-[3px] border-ink p-[clamp(20px,3vw,34px)] shadow-[7px_7px_0_#0B0B0F]";
const STEP_NUM = "outline-num font-display text-[64px] leading-[0.8] font-extrabold tracking-[-0.06em]";
const STEP_TITLE = "font-display text-[clamp(30px,3vw,42px)] leading-none font-extrabold tracking-[-0.04em]";

function lockFor(topic: string): [label: string, pct: number, color: string] {
  const words = topic.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return ["type a topic", 0, "#D4D4D8"];
  if (words === 1) return ["vague af", 25, "#FF8AD1"];
  if (words <= 3) return ["getting there", 60, "#FFB443"];
  return ["locked in.", 100, "#D4FF3F"];
}

const SUBJECT_IDS = SUBJECTS.map(([id]) => id);
const asSubject = (s: string): Subject => (SUBJECT_IDS.includes(s as Subject) ? (s as Subject) : "auto");
const asHeat = (h: string): Heat => (HEATS.some((x) => x.id === h) ? (h as Heat) : "exam");
const dayShort = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

export default function BuilderView() {
  return (
    <Gate fallback={<div className="min-h-screen bg-ink" aria-busy="true" />}>
      {() => <WithQuery>{(q) => <Builder initial={configFromQuery(q)} />}</WithQuery>}
    </Gate>
  );
}

function Builder({ initial }: { initial: MockConfig }) {
  const [cfg, setCfg] = useState<MockConfig>(initial);
  const { data } = useApi<WeakBuilder>("/api/weak-spot");
  const set = (patch: Partial<MockConfig>) => setCfg((c) => ({ ...c, ...patch }));
  const weakest = data?.weakSpots ?? [];
  const recent = data?.recent ?? [];
  const open = data?.open ?? null;
  const ai = data?.ai;
  // The admin caps how long a mock can be.
  const maxQs = Math.max(MIN_QS, Math.min(MAX_QS, ai?.maxQs ?? MAX_QS));
  const n = Math.min(cfg.n, maxQs);

  const mins = minutesFor(n);
  const perQ = Math.round((mins * 60) / n);
  const [lockLabel, lockPct, lockColor] = lockFor(cfg.topic);
  const ready = cfg.topic.trim().length >= 3;
  const order: [string, string, string?][] = [
    ["topic", ready ? cfg.topic.trim() : "not picked yet", ready ? undefined : "text-pink"],
    ["subject", subjectLabel(cfg.subject)],
    ["questions", String(n)],
    ["time", `${mins} min`, "text-lime"],
    ["heat", heatLabel(cfg.heat)],
    ["negative marking", cfg.neg ? "−0.25 each" : "off"],
    ["answers", cfg.reveal === "end" ? "at the end" : "after each Q"],
  ];

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <div className="bg-ink">
        <AppNav />
      </div>

      <header className="relative overflow-hidden border-b-[3px] border-ink bg-ink text-white">
        <div className="page-wrap relative flex flex-wrap items-end justify-between gap-8 pt-[30px] pb-16">
          <div className="flex min-w-0 flex-[1_1_640px] flex-col gap-[18px]">
            <Link href="/mock-tests" className="self-start text-sm font-bold text-zinc-400 hover:text-white">← all mocks</Link>
            <span className="-rotate-2 self-start rounded-full bg-orange px-3.5 py-1.5 text-[13px] font-extrabold tracking-[0.1em] text-ink">NEW · WEAK SPOT MOCK</span>
            <h1 className="flex flex-col">
              <span className="font-serif text-[clamp(48px,5.4vw,80px)] leading-[0.95] font-normal italic">where does</span>
              <span className="font-display text-[clamp(96px,13.5vw,210px)] leading-[0.8] font-extrabold tracking-[-0.075em] text-orange">it hurt?</span>
            </h1>
            <p className="max-w-[560px] text-[19px] leading-normal font-medium text-zinc-300">
              Name the one topic that keeps beating you. We cook a fresh mock on exactly that, with a clock that matches how many questions you pick. No repeats, no filler.
            </p>
          </div>
          <div className="relative h-[250px] w-[260px] flex-none" aria-hidden="true">
            <svg className="anim-spin absolute top-2.5 left-5" width="210" height="210" viewBox="0 0 200 200">
              <circle cx="100" cy="100" r="92" fill="none" stroke="#3F3F46" strokeWidth="3" strokeDasharray="6 10" />
              <circle cx="100" cy="100" r="66" fill="none" stroke="#FF6A2B" strokeWidth="4" />
              <circle cx="100" cy="100" r="38" fill="none" stroke="#3F3F46" strokeWidth="3" />
              <path d="M100 0v36M100 164v36M0 100h36M164 100h36" stroke="#FF6A2B" strokeWidth="4" />
            </svg>
            <Chinu width={120} fill="#D4FF3F" outline="#FFFFFF" shades mood="smirk" decorative className="anim-wiggle absolute top-12 left-[66px]" />
            <span className="absolute top-0 right-0 rotate-6 rounded-[18px] border-[3px] border-white bg-lime px-3 py-2 font-display text-base leading-[1.1] font-extrabold text-ink">
              fresh every
              <br />
              single time
            </span>
          </div>
        </div>
      </header>

      <div className="overflow-hidden border-b-[3px] border-ink bg-orange py-3 text-ink" aria-hidden="true">
        <Marquee className="font-display text-[22px] font-extrabold" text="NAME IT ✦ CLAIM IT ✦ COOK IT ✦ FIX IT ✦ YOUR WEAK SPOT IS JUST A TOPIC YOU HAVEN'T FARMED YET ✦" />
      </div>

      <main className="page-wrap flex flex-wrap items-start gap-8 pt-12 pb-20">
        <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-7">
          {open && (open.begun ? (open.secondsLeft ?? 0) > 0 : true) && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-[26px] border-[3px] border-ink bg-orange px-5 py-4 shadow-hard-sm">
              <span className="flex min-w-0 flex-col">
                <span className="text-xs font-extrabold tracking-[0.12em]">{open.begun ? "STILL ON THE CLOCK" : "COOKED AND WAITING"}</span>
                <span className="font-display text-[22px] leading-[1.1] font-extrabold tracking-[-0.02em] break-words">
                  “{open.topic}” · {open.n} Qs{open.begun && open.secondsLeft !== null ? ` · ${Math.ceil(open.secondsLeft / 60)} min left` : ""}
                </span>
              </span>
              <Link href={`/weak-spot/play?id=${open.id}`} className="flex min-h-12 items-center rounded-full bg-ink px-5 font-display text-base font-extrabold text-lime">
                {open.begun ? "carry on" : "start it"}
              </Link>
            </div>
          )}
          {/* 01 · topic */}
          <section aria-labelledby="ws-s1" className={`${CARD} bg-white`}>
            <div className="flex items-baseline gap-3.5">
              <span className={STEP_NUM} aria-hidden="true">01</span>
              <h2 id="ws-s1" className={STEP_TITLE}>name your weak spot</h2>
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="ws-topic" className="text-[15px] font-extrabold">what topic keeps tripping you up?</label>
              <input
                id="ws-topic"
                type="text"
                value={cfg.topic}
                onChange={(e) => set({ topic: e.target.value.slice(0, 120) })}
                placeholder="e.g. Dogra rulers and their treaties"
                autoComplete="off"
                className="min-h-[72px] w-full rounded-[22px] border-[3px] border-ink bg-cream px-[22px] font-display text-[clamp(20px,2.2vw,28px)] font-extrabold tracking-[-0.02em] placeholder:text-zinc-500 focus:border-electric focus:shadow-[0_0_0_5px_rgba(47,91,255,0.22)] focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-extrabold tracking-[0.12em] text-zinc-600">TARGET LOCK</span>
                <span className="h-3 max-w-[260px] flex-[1_1_160px] overflow-hidden rounded-full border-2 border-ink bg-white" aria-hidden="true">
                  <span className="block h-full transition-[width] duration-200" style={{ width: `${lockPct}%`, background: lockColor }} />
                </span>
                <span className="font-serif text-[22px] italic" aria-live="polite">{lockLabel}</span>
              </div>
              <p className="text-sm font-semibold text-zinc-600">Be specific. &ldquo;History&rdquo; is a vibe. &ldquo;Dogra treaties 1846 to 1860&rdquo; is a target.</p>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-[13px] font-extrabold tracking-[0.1em]">FROM YOUR STATS{weakest.length ? ` · YOUR ${weakest.length} WEAKEST` : ""}</span>
              {weakest.length ? (
                <div className="flex flex-wrap gap-2.5">
                  {weakest.map((w) => {
                    const on = cfg.topic === w.label;
                    return (
                      <button key={w.label} type="button" aria-pressed={on} onClick={() => set({ topic: w.label, subject: asSubject(w.subject) })} className={`${CHIP} ${chipOn(on, "bg-pink")}`}>
                        {w.label}
                        <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-extrabold text-pink">{w.acc}%</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm font-semibold text-zinc-600" aria-busy={!data}>
                  {data ? "Answer at least 5 questions on a J&K GK or Static GK topic and your weakest ones show up here." : "…"}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2.5">
              <span className="text-[13px] font-extrabold tracking-[0.1em]">OR STEAL ONE OF THESE</span>
              <div className="flex flex-wrap gap-2.5">
                {TOPIC_IDEAS.map((w) => {
                  const on = cfg.topic === w.label;
                  return (
                    <button key={w.label} type="button" aria-pressed={on} onClick={() => set({ topic: w.label, subject: w.subject })} className={`${CHIP} ${chipOn(on, "bg-white")}`}>
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 border-t-[2.5px] border-dashed border-zinc-300 pt-[18px]">
              <span id="ws-subject" className="text-[15px] font-extrabold">where does it live?</span>
              <div role="radiogroup" aria-labelledby="ws-subject" className="flex flex-wrap gap-2">
                {SUBJECTS.map(([id, label]) => (
                  <button key={id} type="button" role="radio" aria-checked={cfg.subject === id} onClick={() => set({ subject: id })} className={`${CHIP} ${chipOn(cfg.subject === id, "bg-cream")}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 02 · how many */}
          <section aria-labelledby="ws-s2" className={`${CARD} -rotate-[0.4deg] bg-lime`}>
            <div className="flex items-baseline gap-3.5">
              <span className={STEP_NUM} aria-hidden="true">02</span>
              <h2 id="ws-s2" className={STEP_TITLE}>how many questions?</h2>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-[18px]">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-[clamp(110px,11vw,160px)] leading-[0.78] font-extrabold tracking-[-0.07em] tabular-nums">{n}</span>
                <span className="font-serif text-[34px] italic">questions</span>
              </div>
              <div className="flex rotate-2 flex-col gap-0.5 rounded-[26px] bg-ink px-[22px] py-4 text-white" aria-live="polite">
                <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-400">ON THE CLOCK</span>
                <span className="font-display text-[58px] leading-none font-extrabold tracking-[-0.04em] text-lime tabular-nums">{mins}:00</span>
                <span className="text-[13px] font-bold text-zinc-300">≈ {perQ}s per question</span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ws-n" className="text-[15px] font-extrabold">drag to pick, {MIN_QS} to {maxQs}</label>
              <input
                id="ws-n"
                type="range"
                min={MIN_QS}
                max={maxQs}
                step={1}
                value={n}
                onChange={(e) => set({ n: Number(e.target.value) })}
                aria-valuetext={`${n} questions, ${mins} minutes`}
                className="h-11 w-full cursor-pointer accent-ink"
              />
              <div className="flex justify-between text-[13px] font-extrabold" aria-hidden="true"><span>{MIN_QS}</span><span>{maxQs}</span></div>
            </div>
            <div role="group" aria-label="Quick picks" className="flex flex-wrap gap-2">
              {QUICK_PICKS.filter((k) => k <= maxQs).map((k) => (
                <button key={k} type="button" aria-pressed={n === k} onClick={() => set({ n: k })} className={`min-h-[46px] min-w-[58px] cursor-pointer rounded-full border-[2.5px] border-ink px-3.5 font-display text-base font-extrabold ${n === k ? "bg-ink text-lime" : "bg-white"}`}>
                  {k}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2.5">
              <span className="text-[13px] font-extrabold tracking-[0.1em]">THE CLOCK RULES</span>
              <ol className="grid grid-cols-3 items-end gap-2 sm:grid-cols-6">
                {TIME_TIERS.map((t, i) => {
                  const on = t.mins === mins;
                  return (
                    <li
                      key={t.mins}
                      aria-current={on ? "true" : undefined}
                      className={`flex flex-col gap-0.5 rounded-2xl border-[2.5px] border-ink p-2.5 transition-transform ${on ? "-translate-y-1 bg-ink text-lime shadow-[3px_3px_0_#FF6A2B]" : "bg-white"}`}
                      style={{ height: 78 + i * 16 }}
                    >
                      <span className="font-display text-[26px] leading-none font-extrabold tracking-[-0.04em]">{t.mins}</span>
                      <span className="text-xs font-extrabold">min</span>
                      <span className="mt-auto text-xs font-bold">{t.range} Qs</span>
                    </li>
                  );
                })}
              </ol>
              <p className="text-sm font-semibold">Every 10 more questions adds 5 more minutes. That&rsquo;s a bit quicker than the real paper, on purpose.</p>
            </div>
          </section>

          {/* 03 · heat */}
          <section aria-labelledby="ws-s3" className={`${CARD} bg-white`}>
            <div className="flex items-baseline gap-3.5">
              <span className={STEP_NUM} aria-hidden="true">03</span>
              <h2 id="ws-s3" className={STEP_TITLE}>set the heat</h2>
            </div>
            <div role="radiogroup" aria-label="Difficulty" className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
              {HEATS.map((h) => {
                const on = cfg.heat === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set({ heat: h.id })}
                    className={`flex min-h-[110px] cursor-pointer flex-col items-start gap-1.5 rounded-[22px] border-ink px-[18px] py-4 text-left ${on ? "-rotate-1 border-[3px] shadow-hard-sm" : "border-[2.5px] bg-white"}`}
                    style={on ? { background: h.bg } : undefined}
                  >
                    <span className="font-display text-2xl font-extrabold tracking-[-0.03em]">{h.label}</span>
                    <span className="text-sm leading-[1.4] font-semibold">{h.text}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={cfg.neg}
                onClick={() => set({ neg: !cfg.neg })}
                className="flex min-h-16 flex-[1_1_280px] cursor-pointer items-center justify-between gap-3.5 rounded-[20px] border-[2.5px] border-ink bg-cream py-2.5 pr-4 pl-[18px] text-left"
              >
                <span className="flex flex-col">
                  <span className="text-base font-extrabold">negative marking</span>
                  <span className="text-[13px] font-semibold text-zinc-600">−0.25 for each wrong answer, like the real paper</span>
                </span>
                <span className={`relative h-[34px] w-[58px] flex-none rounded-full border-[2.5px] border-ink ${cfg.neg ? "bg-ink" : "bg-white"}`} aria-hidden="true">
                  <span className={`absolute top-[3px] size-[23px] rounded-full transition-[left] duration-150 ${cfg.neg ? "left-[27px] bg-lime" : "left-[3px] bg-ink"}`} />
                </span>
              </button>
              <div role="radiogroup" aria-label="When to show answers" className="flex flex-[1_1_280px] gap-1.5 rounded-[20px] border-[2.5px] border-ink bg-cream p-1.5">
                {([["end", "exam mode", "answers at the end"], ["each", "learn mode", "the why after each Q"]] as const).map(([id, label, text]) => {
                  const on = cfg.reveal === id;
                  return (
                    <button key={id} type="button" role="radio" aria-checked={on} onClick={() => set({ reveal: id })} className={`flex min-h-[50px] flex-1 cursor-pointer flex-col items-start justify-center rounded-[14px] px-3 py-1 text-left ${on ? "bg-ink text-white" : "text-ink"}`}>
                      <span className="text-[15px] font-extrabold">{label}</span>
                      <span className="text-xs font-semibold">{text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* recently cooked */}
          {recent.length > 0 && (
            <section aria-labelledby="ws-recent" className="flex flex-col gap-3.5">
              <h2 id="ws-recent" className="font-display text-[34px] font-extrabold tracking-[-0.04em]">
                recently cooked <span className="font-serif font-normal tracking-normal italic">by you</span>
              </h2>
              <ul className="flex flex-col gap-2.5">
                {recent.map((r) => {
                  const pct = r.n ? r.right / r.n : 0;
                  const bg = pct >= 0.7 ? "bg-lime" : pct >= 0.5 ? "bg-mango" : "bg-pink";
                  const heat = asHeat(r.heat);
                  return (
                    <li key={r.id} className="flex flex-wrap items-center gap-x-[18px] gap-y-3 rounded-[22px] border-[2.5px] border-ink bg-white py-3 pr-3 pl-5">
                      <span className="flex min-w-0 flex-[1_1_240px] flex-col">
                        <span className="text-[17px] font-extrabold break-words">{r.topic}</span>
                        <span className="text-[13px] font-semibold text-zinc-600">{r.n} Qs · {minutesFor(r.n)} min · {heatLabel(heat)} · {dayShort(r.finishedAt)}</span>
                      </span>
                      <span className={`rounded-[14px] border-[2.5px] border-ink px-3 py-1.5 font-display text-xl font-extrabold tracking-[-0.03em] ${bg}`} aria-label={`${r.right} right out of ${r.n}`}>
                        {r.right}/{r.n}
                      </span>
                      <Link href={`/weak-spot/play?id=${r.id}`} className="flex min-h-[46px] items-center rounded-full border-[2.5px] border-ink bg-white px-[18px] text-sm font-extrabold">report</Link>
                      <button type="button" onClick={() => { set({ topic: r.topic, n: r.n, heat, subject: asSubject(r.subject) }); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="min-h-[46px] cursor-pointer rounded-full border-[2.5px] border-ink bg-white px-[18px] text-sm font-extrabold">
                        run it back
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* order summary */}
        <aside aria-labelledby="ws-order" className="flex min-w-0 flex-[1_1_340px] flex-col gap-4 rounded-[32px] bg-ink p-[26px] text-white shadow-[7px_7px_0_#FF6A2B] lg:sticky lg:top-6">
          <div className="flex items-center justify-between gap-2.5">
            <h2 id="ws-order" className="font-display text-[34px] font-extrabold tracking-[-0.04em]">your order</h2>
            <span className="font-serif text-[22px] text-orange italic">table for 1</span>
          </div>
          <dl className="flex flex-col">
            {order.map(([k, v, cls]) => (
              <div key={k} className="flex justify-between gap-4 border-b-2 border-dashed border-zinc-700 py-3">
                <dt className="text-sm font-bold text-zinc-400">{k}</dt>
                <dd className={`min-w-0 text-right text-[15px] font-extrabold break-words ${cls ?? ""}`}>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-baseline justify-between gap-2.5">
            <span className="font-serif text-[26px] italic">total</span>
            <span className="font-display text-[28px] font-extrabold tracking-[-0.03em] text-lime">{n} Qs · {mins}:00</span>
          </div>
          {ready ? (
            <Link href={playHref({ ...cfg, n, topic: cfg.topic.trim() })} className="flex min-h-[66px] items-center justify-between gap-3 rounded-full bg-lime pr-2 pl-6 font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink shadow-[4px_4px_0_#FF8AD1]">
              cook my mock <ArrowCircle size={50} bg="#0B0B0F" color="#D4FF3F" />
            </Link>
          ) : (
            <button type="button" disabled className="min-h-[66px] cursor-not-allowed rounded-full border-[2.5px] border-dashed border-zinc-500 font-display text-[19px] font-extrabold text-zinc-400">
              name a topic first
            </button>
          )}
          <p className="text-[13px] leading-normal text-zinc-400">
            {ai?.on
              ? "Part of each mock comes from the question bank and part is written fresh by AI in the JKSSB style, with every answer checked before it reaches you."
              : "Questions come from the CurryAF question bank, checked before they went live."}{" "}
            Spot a wrong one? Report it, and if it gets fixed you earn +25 aura.
          </p>
          {ai?.on && (
            <p className="rounded-2xl border-2 border-dashed border-zinc-700 px-3 py-2.5 text-[13px] leading-normal text-zinc-400">
              Fresh AI questions: {ai.left} of {ai.perDay} mock{ai.perDay === 1 ? "" : "s"} left today
              {ai.tier === "free" && ai.proPerDay > ai.freePerDay ? ` (Pro gets ${ai.proPerDay} a day)` : ""}. After that, mocks come from the question bank, as many as you like.
            </p>
          )}
        </aside>
      </main>

      <SiteFooter />
    </div>
  );
}
