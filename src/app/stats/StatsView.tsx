"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteFooter } from "@/components/site";
import { Logo } from "@/components/ui";
import { DAILY_SCORES_30, HEATMAP_COUNTS, HEATMAP_WEEKS, SUBJECT_ACCURACY, TOPIC_STATS, type TopicStatus } from "@/data/sample";

type Range = "7d" | "14d" | "30d";

const RANGES: [Range, string][] = [["7d", "7 days"], ["14d", "14 days"], ["30d", "30 days"]];
const RANGE_LABEL: Record<Range, string> = { "7d": "last 7 days", "14d": "last 14 days", "30d": "last 30 days" };
const RANGE_DAYS: Record<Range, number> = { "7d": 7, "14d": 14, "30d": 30 };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TODAY = new Date(2026, 10, 27);
const fmt = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;

/** Sequential blue ramp for the heatmap, lightest to darkest. */
const HEAT = ["#EEF2FF", "#C7D4FD", "#8FA8FC", "#2F5BFF", "#1E3AA8"];
const HEAT_TEXT = ["#0B0B0F", "#0B0B0F", "#0B0B0F", "#FFFFFF", "#FFFFFF"];

const SUBJECT_COLOR: Record<string, string> = Object.fromEntries(SUBJECT_ACCURACY.map((s) => [s.name, s.color]));

const STATUS: Record<TopicStatus, { label: string; bg: string; icon: string }> = {
  strong: { label: "strong", bg: "#D4FF3F", icon: "M5 12l5 5 9-10" },
  okay: { label: "okay", bg: "#FFFFFF", icon: "M5 12h14" },
  weak: { label: "needs work", bg: "#FF8AD1", icon: "M12 7v6M12 17v.5" },
};

const CARD = "m-0 flex flex-col gap-4 rounded-[32px] border-[3px] border-ink bg-white p-[26px] shadow-hard";

export default function StatsView() {
  const [range, setRange] = useState<Range>("14d");
  const [hover, setHover] = useState(-1);
  const [asTable, setAsTable] = useState(false);

  const scores = DAILY_SCORES_30.slice(-RANGE_DAYS[range]);
  const n = scores.length;
  const avg = scores.reduce((a, b) => a + b, 0) / n;
  const bars = scores.map((score, i) => ({ score, date: fmt(new Date(2026, 10, TODAY.getDate() - (n - 1 - i))) }));
  const showTick = (i: number) => n <= 14 || i % 5 === (n - 1) % 5;
  const chartSub = `${RANGE_LABEL[range]} · one drop per day, out of 15`;

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <div className="bg-ink text-white">
        <nav aria-label="Main" className="nav-links page-wrap flex flex-wrap items-center justify-between gap-4 border-b-[1.5px] border-zinc-800 py-[18px]">
          <Logo size={24} />
          <div className="flex flex-wrap gap-x-[26px] gap-y-1.5 text-[15px] font-semibold">
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/stats" aria-current="page" className="text-lime">My stats</Link>
            <Link href="/mock-tests">Mock Tests</Link>
            <Link href="/league">District League</Link>
          </div>
          <span className="flex size-11 items-center justify-center rounded-full border-[3px] border-white bg-pink font-display text-lg font-extrabold text-ink">Z</span>
        </nav>

        <header className="page-wrap flex flex-col gap-7 pt-11 pb-[60px]">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <h1 className="flex flex-col">
              <span className="font-display text-[clamp(110px,13vw,200px)] leading-[0.8] font-extrabold tracking-[-0.08em] text-lime">your stats.</span>
              <span className="mt-3 font-serif text-[clamp(32px,3.4vw,50px)] leading-[1.1] font-normal italic">the numbers don&apos;t lie. luckily, they&apos;re on your side.</span>
            </h1>
            <div role="group" aria-label="Time range" className="flex gap-1.5 rounded-full border-[1.5px] border-zinc-700 bg-zinc-900 p-[5px]">
              {RANGES.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={range === id} onClick={() => { setRange(id); setHover(-1); }} className={`min-h-[42px] cursor-pointer rounded-full px-[18px] text-sm font-extrabold ${range === id ? "bg-lime text-ink" : "text-white"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
            <Tile bg="bg-lime" label="QUESTIONS ANSWERED" value={String(n * 15)} sub={`${n} daily drops · ${RANGE_LABEL[range]}`} />
            <Tile bg="bg-white" tilt="-rotate-1" label="ACCURACY" value={`${Math.round((avg / 15) * 100)}%`} sub={`avg ${avg.toFixed(1)} / 15 per drop`} />
            <Tile bg="bg-orange" label="BEST STREAK" value="12 days" sub="current: 8. you're coming for it." />
            <Tile bg="bg-electric text-white" tilt="rotate-1" label="SRINAGAR RANK" value="#3" sub="up from #9 a month ago" />
          </div>
        </header>
      </div>

      <section className="page-wrap flex flex-wrap gap-6 pt-14 pb-5">
        <figure className={`${CARD} min-w-0 flex-[2_1_640px]`}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <figcaption className="flex flex-col gap-0.5">
              <span className="font-display text-[28px] font-extrabold tracking-[-0.03em]">Daily drop score</span>
              <span className="text-sm font-semibold text-zinc-600">{chartSub}</span>
            </figcaption>
            <button type="button" aria-pressed={asTable} onClick={() => setAsTable(!asTable)} className="min-h-10 cursor-pointer rounded-full border-2 border-ink bg-white px-4 text-[13px] font-extrabold">
              {asTable ? "show chart" : "show as table"}
            </button>
          </div>

          {asTable ? (
            <div className="max-h-[300px] overflow-auto rounded-[18px] border-2 border-ink">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th scope="col" className="border-b-[1.5px] border-[#E4E0D5] px-4 py-3.5 text-left text-xs font-extrabold tracking-widest text-zinc-600">DATE</th>
                    <th scope="col" className="border-b-[1.5px] border-[#E4E0D5] px-4 py-3.5 text-left text-xs font-extrabold tracking-widest text-zinc-600">SCORE (OF 15)</th>
                  </tr>
                </thead>
                <tbody>
                  {bars.map((b) => (
                    <tr key={b.date}>
                      <td className="border-b-[1.5px] border-[#E4E0D5] px-4 py-3">{b.date}</td>
                      <td className="border-b-[1.5px] border-[#E4E0D5] px-4 py-3 font-extrabold">{b.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="relative ml-[34px] h-[260px]">
                {[0, 5, 10, 15].map((v) => (
                  <div key={v} className={`absolute inset-x-0 ${v === 0 ? "border-t-2 border-ink" : "border-t border-[#E4E0D5]"}`} style={{ bottom: `${(v / 15) * 100}%` }}>
                    <span className="absolute -top-2 -left-[34px] w-[26px] text-right text-xs font-semibold text-zinc-600">{v}</span>
                  </div>
                ))}
                <div className="absolute inset-0 flex items-end" style={{ gap: n > 14 ? 3 : 8 }}>
                  {bars.map((b, i) => {
                    const h = (b.score / 15) * 100;
                    const hot = hover === i;
                    return (
                      <div key={b.date} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(-1)}>
                        <div className="w-full rounded-t-[4px] transition-colors duration-100" style={{ height: `${h}%`, background: hot ? "#1E3AA8" : "#2F5BFF" }} />
                        {hot && (
                          <div className="pointer-events-none absolute left-1/2 z-[3] flex -translate-x-1/2 flex-col items-center rounded-xl bg-ink px-3 py-2 whitespace-nowrap text-white" style={{ bottom: `calc(${h}% + 10px)` }}>
                            <span className="text-xs font-bold text-zinc-300">{b.date}</span>
                            <span className="font-display text-lg font-extrabold">{b.score}/15</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="ml-[34px] flex" style={{ gap: n > 14 ? 3 : 8 }} aria-hidden="true">
                {bars.map((b, i) => (
                  <span key={b.date} className="flex-1 text-center text-[11px] font-semibold whitespace-nowrap text-zinc-600">
                    {showTick(i) ? (n <= 7 ? b.date : b.date.split(" ")[0]) : ""}
                  </span>
                ))}
              </div>
            </>
          )}
        </figure>

        <figure className={`${CARD} min-w-0 flex-[1_1_340px] gap-[18px]`}>
          <figcaption className="flex flex-col gap-0.5">
            <span className="font-display text-[28px] font-extrabold tracking-[-0.03em]">Accuracy by subject</span>
            <span className="text-sm font-semibold text-zinc-600">{chartSub}</span>
          </figcaption>
          {SUBJECT_ACCURACY.map((s) => {
            const pct = s.byRange[range];
            return (
              <div key={s.name} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[15px]">
                  <span className="font-bold">{s.name}</span>
                  <span className="font-display text-lg font-extrabold">{pct}%</span>
                </div>
                <div className="h-[22px] overflow-hidden rounded-md bg-cream">
                  <div className="h-full rounded-r-md" style={{ width: `${pct}%`, background: s.color }} />
                </div>
              </div>
            );
          })}
          <p className="mt-auto rounded-[18px] bg-cream px-4 py-3.5 text-[15px] leading-normal">
            <span className="font-serif text-xl italic">tl;dr </span>J&amp;K GK is your superpower. Static GK is where the next 10 marks are hiding.
          </p>
        </figure>
      </section>

      <section className="page-wrap flex flex-wrap gap-6 pt-6 pb-5">
        <figure className={`${CARD} min-w-0 flex-[1_1_420px]`}>
          <figcaption className="flex flex-col gap-0.5">
            <span className="font-display text-[28px] font-extrabold tracking-[-0.03em]">Questions per day</span>
            <span className="text-sm font-semibold text-zinc-600">Last 5 weeks · darker means more practice</span>
          </figcaption>
          <div className="grid grid-cols-[40px_repeat(7,minmax(0,1fr))] items-center gap-1.5">
            <span />
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i} className="text-center text-xs font-bold text-zinc-600">{d}</span>
            ))}
            {HEATMAP_WEEKS.map((week, wi) => (
              <HeatRow key={week} week={week} counts={HEATMAP_COUNTS.slice(wi * 7, wi * 7 + 7)} isLast={wi === HEATMAP_WEEKS.length - 1} />
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-600">
            <span>fewer</span>
            {HEAT.map((c) => <span key={c} className="h-3.5 w-[22px] rounded" style={{ background: c }} />)}
            <span>more</span>
          </div>
        </figure>

        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4">
          <Insight bg="bg-lilac" label="YOU PEAK AT" value="7–9 AM" text="Your morning drops score 1.4 points higher. Early bird gets the marks." />
          <Insight bg="bg-white" tilt="-rotate-1" label="SPEED" value="33 s / Q" text="Exam pace with time to spare for review." />
          <Insight bg="bg-pink" label="SMART SKIPS" value="+4.5 marks" text="saved this month by not guessing in mocks. big brain." />
        </div>
      </section>

      <section className="page-wrap pt-6 pb-20">
        <div className={CARD}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-[28px] font-extrabold tracking-[-0.03em]">Topic by topic</h2>
            <Link href="/jk-gk" className="text-sm font-extrabold underline underline-offset-[3px]">practise weak topics →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-[15px]">
              <thead>
                <tr>
                  {["TOPIC", "SUBJECT", "ATTEMPTED", "ACCURACY", "VS LAST MONTH", "STATUS"].map((h) => (
                    <th key={h} scope="col" className="border-b-[1.5px] border-[#E4E0D5] px-4 py-3.5 text-left text-xs font-extrabold tracking-widest whitespace-nowrap text-zinc-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TOPIC_STATS.map((t) => {
                  const st = STATUS[t.status];
                  return (
                    <tr key={t.name} className="[&>td]:border-b-[1.5px] [&>td]:border-[#E4E0D5] [&>td]:px-4 [&>td]:py-3.5 [&>td]:whitespace-nowrap">
                      <td className="font-extrabold">{t.name}</td>
                      <td>
                        <span className="inline-flex items-center gap-2">
                          <span className="inline-block size-2.5 rounded-full" style={{ background: SUBJECT_COLOR[t.subject] }} />
                          {t.subject}
                        </span>
                      </td>
                      <td>{t.attempted}</td>
                      <td className="font-display text-lg font-extrabold">{t.accuracy}%</td>
                      <td className="font-bold">{t.trend}</td>
                      <td>
                        <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-2.5 py-0.5 text-[13px] font-extrabold" style={{ background: st.bg }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={st.icon} /></svg>
                          {st.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <p className="mt-4 text-[13px] text-zinc-600">All figures on this page are sample data for the design.</p>
      </section>

      <SiteFooter />
    </div>
  );
}

function Tile({ bg, tilt = "", label, value, sub }: { bg: string; tilt?: string; label: string; value: string; sub: string }) {
  return (
    <div className={`flex flex-col gap-1 rounded-[28px] p-[22px] text-ink ${bg} ${tilt}`}>
      <span className="text-xs font-extrabold tracking-[0.12em]">{label}</span>
      <span className="font-display text-[72px] leading-[0.95] font-extrabold tracking-[-0.06em]">{value}</span>
      <span className="text-sm font-bold">{sub}</span>
    </div>
  );
}

function Insight({ bg, tilt = "", label, value, text }: { bg: string; tilt?: string; label: string; value: string; text: string }) {
  return (
    <div className={`flex flex-col gap-1 rounded-[28px] border-[3px] border-ink p-[22px] ${bg} ${tilt}`}>
      <span className="text-xs font-extrabold tracking-[0.12em]">{label}</span>
      <span className="font-display text-5xl leading-none font-extrabold tracking-[-0.05em]">{value}</span>
      <span className="text-[15px] font-semibold">{text}</span>
    </div>
  );
}

function HeatRow({ week, counts, isLast }: { week: string; counts: number[]; isLast: boolean }) {
  return (
    <>
      <span className="text-[11px] leading-[1.1] font-bold text-zinc-600">{week.replace(" ", " ")}</span>
      {counts.map((v, di) => {
        const future = isLast && di > 4;
        const lvl = v === 0 ? 0 : v <= 15 ? 2 : v <= 30 ? 3 : 4;
        const title = future ? "Upcoming" : `${v} questions`;
        return future ? (
          <span key={di} title={title} aria-label={title} className="h-10 rounded-lg border-2 border-dashed border-zinc-300" />
        ) : (
          <span key={di} title={title} aria-label={title} className="flex h-10 items-center justify-center rounded-lg text-[11px] font-extrabold" style={{ background: HEAT[lvl], color: HEAT_TEXT[lvl] }}>
            {v}
          </span>
        );
      })}
    </>
  );
}
