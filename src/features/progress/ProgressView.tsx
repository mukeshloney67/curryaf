"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { ButtonLink, Segmented } from "@/design/ui";
import type { Badge } from "@/content/badges";
import { useApi } from "@/lib/api";
import type { ProgressData } from "@/lib/types";
import { Loadable } from "../app/Loadable";
import { ProgressHeader } from "./ProgressNav";
import { AuraLevel, Medal, StreakFlame } from "./widgets";

/* Chart inks. One hue for the learner's own numbers; accent hues only where the accent is the identity.
   The Australian yellow is stepped darker for marks so it holds up on white (labels carry the name). */
const INK = "#7C5CFF";
const MARK: Record<AccentId, string> = { uk: "#DA3224", us: "#2D4EF5", au: "#E0A300" };
const HEAT = ["#ECEAF4", "#D9CFFF", "#A893FF", "#7C5CFF", "#4A2DC4"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const fmtMins = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`);

/* ── This week: columns against the daily goal ─────────────────────────── */

function WeekChart({ goal, week, today: TODAY }: { goal: number; week: number[]; today: number }) {
  const reduce = useReducedMotion();
  const [view, setView] = useState<"chart" | "table">("chart");
  const [hover, setHover] = useState<number | null>(null);
  // Scale to the bigger of the goal and the best day, with headroom, so the goal line always shows.
  const max = Math.max(goal * 1.5, ...week) || 1;
  const H = 168;
  const total = week.reduce((a, b) => a + b, 0);
  const hit = week.slice(0, TODAY + 1).filter((m) => m >= goal).length;
  return (
    <section aria-labelledby="week-h" className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="week-h" className="text-lg font-semibold">
            This week
          </h2>
          <p className="mt-1 text-mute">
            <span className="display-tight mr-1.5 text-[34px] text-night tabular">{total}</span>
            minutes · goal met {hit} of {TODAY + 1} days so far
          </p>
        </div>
        <Segmented
          label="Show as"
          size="sm"
          value={view}
          onChange={setView}
          options={[
            { value: "chart", label: "Chart" },
            { value: "table", label: "Table" },
          ]}
        />
      </div>
      {view === "chart" ? (
        <div className="relative mt-6" style={{ height: H + 28 }}>
          {/* Goal line */}
          <div className="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-mute/70" style={{ top: H - (goal / max) * H }} aria-hidden="true">
            <span className="absolute -top-6 right-0 bg-white pl-2 text-[13px] font-semibold text-mute">Goal {goal} min</span>
          </div>
          <div className="absolute inset-x-0 border-t border-night/10" style={{ top: H }} aria-hidden="true" />
          <ol className="absolute inset-0 grid grid-cols-7" aria-label="Minutes practised each day this week">
            {week.map((m, i) => {
              const future = i > TODAY;
              const h = Math.min(1, m / max) * H;
              return (
                <li
                  key={i}
                  tabIndex={0}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  aria-label={`${DAYS[i]}: ${future ? "to come" : `${m} minutes`}`}
                  className="relative flex flex-col items-center rounded-xl outline-none focus-visible:bg-night/[0.04]"
                >
                  <div className="relative w-full" style={{ height: H }}>
                    {!future && m > 0 && (
                      <motion.span
                        className="absolute bottom-0 left-1/2 w-[min(24px,60%)] -translate-x-1/2 rounded-t-[4px]"
                        style={{ background: INK, opacity: hover === null || hover === i ? 1 : 0.45 }}
                        initial={reduce ? false : { height: 0 }}
                        animate={{ height: h }}
                        transition={{ type: "spring", stiffness: 120, damping: 18, delay: reduce ? 0 : i * 0.05 }}
                      />
                    )}
                    {hover === i && (
                      <span className="absolute left-1/2 z-[2] -translate-x-1/2 rounded-xl bg-night px-2.5 py-1.5 text-center text-[13px] whitespace-nowrap text-white shadow-lift" style={{ bottom: Math.max(h, 8) + 8 }}>
                        <span className="block font-semibold">{DAYS[i]}</span>
                        {future ? "To come" : `${m} min${m >= goal ? ", goal met" : ""}`}
                      </span>
                    )}
                  </div>
                  <span className={`mt-2 text-[13px] font-semibold ${i === TODAY ? "text-night" : "text-mute"}`}>{i === TODAY ? "Today" : DAYS[i].slice(0, 3)}</span>
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <table className="mt-5 w-full text-left text-[15px]">
          <caption className="sr-only">Minutes practised each day this week</caption>
          <thead>
            <tr className="border-b border-night/10 text-mute">
              <th className="py-2 font-semibold">Day</th>
              <th className="py-2 text-right font-semibold">Minutes</th>
              <th className="py-2 text-right font-semibold">Goal</th>
            </tr>
          </thead>
          <tbody>
            {week.map((m, i) => (
              <tr key={i} className="border-b border-night/[0.06]">
                <td className="py-2">{DAYS[i]}</td>
                <td className="py-2 text-right tabular">{i > TODAY ? "–" : m}</td>
                <td className="py-2 text-right">{i > TODAY ? "–" : m >= goal ? "Met" : "Not yet"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

/* ── Accents: where the time went, and how far along each path is ──────── */

function AccentSplit({ empty, tracks: TRACKS }: { empty: boolean; tracks: ProgressData["accents"] }) {
  const total = ACCENT_ORDER.reduce((a, id) => a + TRACKS[id].minutes, 0);
  return (
    <section aria-labelledby="acc-h" className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-7">
      <h2 id="acc-h" className="text-lg font-semibold">
        Your three accents
      </h2>
      {empty || !total ? (
        <p className="mt-2 text-mute">Time and lessons for each accent show up here after your first lesson.</p>
      ) : (
        <>
          <p className="mt-1 text-mute">Where your {fmtMins(total)} went</p>
          <div className="mt-4 flex h-4 w-full gap-[2px]" role="img" aria-label={ACCENT_ORDER.map((id) => `${ACCENTS[id].name} ${TRACKS[id].minutes} minutes`).join(", ")}>
            {ACCENT_ORDER.map((id, i) => (
              <span
                key={id}
                className={`h-full ${i === 0 ? "rounded-l-[4px]" : ""} ${i === ACCENT_ORDER.length - 1 ? "rounded-r-[4px]" : ""}`}
                style={{ width: `${(TRACKS[id].minutes / total) * 100}%`, background: MARK[id] }}
                title={`${ACCENTS[id].name}: ${fmtMins(TRACKS[id].minutes)}`}
              />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px]">
            {ACCENT_ORDER.map((id) => (
              <li key={id} className="inline-flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: MARK[id] }} aria-hidden="true" />
                {ACCENTS[id].name} <span className="text-mute tabular">{fmtMins(TRACKS[id].minutes)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <ul className="mt-6 flex flex-col divide-y divide-night/[0.06]">
        {ACCENT_ORDER.map((id) => {
          const T = TRACKS[id];
          const done = T.done;
          const pct = T.total ? done / T.total : 0;
          return (
            <li key={id}>
              <Link href={ACCENTS[id].href} className="group flex items-center gap-4 py-4">
                <AccentBadge id={id} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold">
                      <span className="sm:hidden">{ACCENTS[id].name}</span>
                      <span className="hidden sm:inline">{ACCENTS[id].long}</span>
                    </span>
                    <span className="text-[14px] text-mute tabular">
                      {done} of {T.total} lessons
                    </span>
                  </span>
                  <span className="mt-2 block h-2 w-full overflow-hidden rounded-full bg-night/[0.07]" role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${ACCENTS[id].long} lessons`}>
                    <span className="block h-full rounded-full" style={{ width: `${pct * 100}%`, background: MARK[id] }} />
                  </span>
                  {!empty && (
                    <span className="mt-1.5 block text-[13px] text-mute">
                      {T.words} words · {T.speakingMins} min speaking
                    </span>
                  )}
                </span>
                <Icon name="chevronRight" size={20} className="text-mute transition group-hover:translate-x-0.5" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ── Skills: accuracy as horizontal bars ──────────────────────────────── */

function Skills({ skills, weakest }: { skills: ProgressData["skills"]; weakest: ProgressData["weakest"] }) {
  const entries = Object.entries(skills) as [string, number | null][];
  const empty = entries.every(([, v]) => v === null);
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="skills-h" className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-7">
      <h2 id="skills-h" className="text-lg font-semibold">
        Skills
      </h2>
      <p className="mt-1 text-mute">Share of answers right, last 30 days</p>
      {empty ? (
        <p className="mt-6 rounded-2xl bg-paper p-4 text-mute">Each skill gets a score once you&apos;ve answered a few questions in it.</p>
      ) : (
        <>
          <ul className="mt-5 flex flex-col gap-3.5">
            {entries.map(([k, v], i) => (
              <li key={k} className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-3">
                <span className="text-[15px] font-semibold">
                  {k}
                  {k === weakest?.name && <span className="block text-[12px] font-semibold text-mute">Weakest</span>}
                </span>
                {v === null ? (
                  <span className="text-[14px] text-mute">Not enough answers yet</span>
                ) : (
                <span className="flex items-center gap-2">
                  <span className="relative h-3 flex-1">
                    <motion.span
                      className="absolute inset-y-0 left-0 rounded-r-[4px]"
                      style={{ background: INK }}
                      initial={reduce ? false : { width: 0 }}
                      animate={{ width: `${v * 100}%` }}
                      transition={{ type: "spring", stiffness: 80, damping: 20, delay: reduce ? 0 : i * 0.05 }}
                    />
                  </span>
                  <span className="w-9 text-right text-[14px] font-semibold tabular">{Math.round(v * 100)}%</span>
                </span>
                )}
              </li>
            ))}
          </ul>
          {weakest && (
            <ButtonLink href={weakest.href} variant="soft" size="sm" icon="target" className="mt-6">
              Practise {weakest.name.toLowerCase()}
            </ButtonLink>
          )}
        </>
      )}
    </section>
  );
}

/* ── Last four weeks: one cell per day, darker = more minutes ──────────── */

function FourWeeks({ empty, weeks: data, today: TODAY }: { empty: boolean; weeks: (number | null)[][]; today: number }) {
  const [focus, setFocus] = useState<[number, number] | null>(null);
  const level = (m: number | null) => (m === null ? -1 : m === 0 ? 0 : m < 8 ? 1 : m < 13 ? 2 : m < 20 ? 3 : 4);
  const weekLabel = ["3 weeks ago", "2 weeks ago", "Last week", "This week"];
  const info = focus ? `${DAYS[focus[1]]}, ${weekLabel[focus[0]].toLowerCase()}: ${data[focus[0]][focus[1]] ?? 0} min` : empty ? "Your first square fills in after today's practice." : "Point at a day to see its minutes.";
  return (
    <section aria-labelledby="month-h" className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-7">
      <h2 id="month-h" className="text-lg font-semibold">
        Last four weeks
      </h2>
      <div className="mt-4 grid max-w-[460px] grid-cols-[84px_repeat(7,minmax(0,1fr))] gap-1.5 sm:gap-2">
        <span />
        {DAYS.map((d) => (
          <span key={d} className="text-center text-[12px] font-semibold text-mute">
            {d[0]}
          </span>
        ))}
        {data.map((w, wi) => (
          <div key={wi} className="contents">
            <span className="self-center text-[12px] font-semibold text-mute">{weekLabel[wi]}</span>
            {w.map((m, di) => {
              const lv = level(m);
              const today = wi === 3 && di === TODAY;
              return (
                <button
                  key={di}
                  type="button"
                  disabled={m === null}
                  onMouseEnter={() => setFocus([wi, di])}
                  onMouseLeave={() => setFocus(null)}
                  onFocus={() => setFocus([wi, di])}
                  onBlur={() => setFocus(null)}
                  aria-label={`${DAYS[di]}, ${weekLabel[wi]}: ${m === null ? "to come" : `${m} minutes`}`}
                  className={`aspect-square w-full rounded-[8px] ${today ? "outline-2 outline-offset-2 outline-night" : ""} ${m === null ? "border border-dashed border-night/15" : ""}`}
                  style={{ background: lv < 0 ? "transparent" : HEAT[lv] }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-mute" aria-live="polite">
          {info}
        </p>
        <span className="inline-flex items-center gap-1.5 text-[12px] text-mute" aria-hidden="true">
          Less
          {HEAT.map((c) => (
            <span key={c} className="size-3 rounded-[3px]" style={{ background: c }} />
          ))}
          More
        </span>
      </div>
    </section>
  );
}

/* ── Latest badges ────────────────────────────────────────────────────── */

function LatestBadges({ got, next, aim }: { got: Badge[]; next: Badge[]; aim: Badge[] }) {
  const empty = got.length === 0;
  return (
    <section aria-labelledby="badges-h" className="flex flex-col rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 id="badges-h" className="text-lg font-semibold">
          {empty ? "Badges to aim for" : "Latest badges"}
        </h2>
        <Link href="/achievements" className="inline-flex min-h-10 items-center text-[15px] font-semibold underline decoration-2 underline-offset-4">
          All badges
        </Link>
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-3">
        {(empty ? aim : got).map((b) => (
          <li key={b.id} className="flex flex-col items-center gap-2 rounded-[22px] bg-paper p-4 text-center">
            <Medal badge={b} size={64} />
            <span className="text-[14px] leading-tight font-semibold">{b.name}</span>
            <span className="text-[12px] text-mute">{b.got ?? "Locked"}</span>
          </li>
        ))}
      </ul>
      {next.length > 0 && (
        <ul className="mt-5 flex flex-col gap-3">
          {next.map((b) => (
            <li key={b.id} className="flex items-center gap-3">
              <Medal badge={b} size={36} />
              <span className="min-w-0 flex-1">
                <span className="flex justify-between text-[14px] font-semibold">
                  {b.name}
                  <span className="text-mute tabular">
                    {b.progress![0]}/{b.progress![1]}
                  </span>
                </span>
                <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-night/[0.07]">
                  <span className="block h-full rounded-full" style={{ width: `${(b.progress![0] / b.progress![1]) * 100}%`, background: INK }} />
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────── */

function ProgressPage({ d }: { d: ProgressData }) {
  const empty = d.empty;
  const totals = [
    { label: "Time practised", value: fmtMins(d.totals.minutesTotal) },
    { label: "Words learned", value: d.totals.wordsLearned.toLocaleString("en-GB") },
    { label: "Lessons finished", value: String(d.totals.lessonsDone) },
    { label: "Time speaking", value: fmtMins(d.totals.speakingMinutes) },
  ];
  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <ProgressHeader title="Progress" sub={empty ? "Everything you do lands here. Finish a lesson and watch it fill up." : "How much you've practised, how each accent is going, and where to focus next."} />

      {empty && (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-[32px] bg-aura-tint p-6 text-center sm:flex-row sm:text-left">
          <Mascot size={84} mood="wink" />
          <div className="flex-1">
            <p className="text-lg font-semibold text-aura-deep">Nothing to chart yet</p>
            <p className="text-aura-deep/80">Your first lesson takes about five minutes. Your streak, skills and accents start counting from there.</p>
          </div>
          <ButtonLink href="/home" variant="primary" icon="play">
            Start a lesson
          </ButtonLink>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <WeekChart goal={d.goal} week={d.week} today={d.weekday} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <section aria-labelledby="streak-h" className="flex items-center gap-5 rounded-[32px] bg-flame-tint p-6">
            <StreakFlame n={d.streak.current} size={76} />
            <div>
              <h2 id="streak-h" className="text-lg font-semibold text-[#a83f00]">
                {d.streak.current ? `${d.streak.current}-day streak` : "No streak yet"}
              </h2>
              <p className="text-[15px] text-[#a83f00]/80">
                {!d.streak.current ? "Practise today to start one." : d.streak.doneToday ? `Best: ${d.streak.best} days` : `Practise today to keep it. Best: ${d.streak.best} days`}
              </p>
            </div>
          </section>
          <section aria-label="Level" className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06]">
            <AuraLevel aura={d.level.aura} />
            <Link href="/achievements" className="mt-4 inline-flex min-h-10 items-center gap-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">
              See your badges
            </Link>
          </section>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[28px] bg-night/[0.06] ring-1 ring-night/[0.06] lg:grid-cols-4">
        {totals.map((t) => (
          <div key={t.label} className="bg-white p-5">
            <dt className="text-[14px] font-semibold text-mute">{t.label}</dt>
            <dd className="display-tight mt-1 text-[clamp(26px,3vw,36px)] tabular">{t.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AccentSplit empty={empty} tracks={d.accents} />
        <Skills skills={d.skills} weakest={d.weakest} />
        <FourWeeks empty={empty} weeks={d.fourWeeks} today={d.weekday} />
        <LatestBadges got={d.latestBadges} next={d.latestBadges.length ? d.nextBadges : []} aim={d.aimFor} />
      </div>
    </div>
  );
}

export function ProgressView() {
  const { data, error, mutate } = useApi<ProgressData>("/api/progress");
  return (
    <Loadable data={data} error={error} retry={() => mutate()}>
      {(d) => <ProgressPage d={d} />}
    </Loadable>
  );
}
