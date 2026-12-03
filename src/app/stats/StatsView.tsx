"use client";

import Link from "next/link";
import { useState } from "react";
import Gate from "@/components/Gate";
import ProfileAvatar from "@/components/ProfileAvatar";
import { SiteFooter } from "@/components/site";
import { Logo } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { Stats } from "@/lib/types";

type Range = "7d" | "14d" | "30d";
type TopicStatus = Stats["topics"][number]["status"];

const RANGES: [Range, string][] = [["7d", "7 days"], ["14d", "14 days"], ["30d", "30 days"]];
const RANGE_LABEL: Record<Range, string> = { "7d": "last 7 days", "14d": "last 14 days", "30d": "last 30 days" };
const RANGE_DAYS: Record<Range, number> = { "7d": 7, "14d": 14, "30d": 30 };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-11-27" → "27 Nov". */
const fmt = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;

/** Sequential blue ramp for the heatmap, lightest to darkest. */
const HEAT = ["#EEF2FF", "#C7D4FD", "#8FA8FC", "#2F5BFF", "#1E3AA8"];
const HEAT_TEXT = ["#0B0B0F", "#0B0B0F", "#0B0B0F", "#FFFFFF", "#FFFFFF"];

const SUBJECT_COLOR: Record<string, string> = { "Current Affairs": "#E8590C", "Static GK": "#2F5BFF", "J&K GK": "#B8329E" };

const STATUS: Record<TopicStatus, { label: string; bg: string; icon: string }> = {
  strong: { label: "strong", bg: "#D4FF3F", icon: "M5 12l5 5 9-10" },
  okay: { label: "okay", bg: "#FFFFFF", icon: "M5 12h14" },
  weak: { label: "needs work", bg: "#FF8AD1", icon: "M12 7v6M12 17v.5" },
};

const CARD = "m-0 flex flex-col gap-4 rounded-[32px] border-[3px] border-ink bg-white p-[26px] shadow-hard";

/** Where to practise a topic from the stats table. */
function practiceLink(key: string | null) {
  if (!key) return "/current-affairs";
  const [area, id] = key.split(":");
  return `/${area === "static" ? "static-gk" : "jk-gk"}?topic=${id}#topic-detail`;
}

export default function StatsView() {
  return <Gate fallback={<div className="min-h-screen bg-ink" aria-busy="true" />}>{() => <StatsPage />}</Gate>;
}

function StatsPage() {
  const { data } = useApi<Stats>("/api/stats");
  const [range, setRange] = useState<Range>("14d");
  const [hover, setHover] = useState(-1);
  const [asTable, setAsTable] = useState(false);
  if (!data) return <div className="min-h-screen bg-ink" aria-busy="true" />;

  const days = data.daily.slice(-RANGE_DAYS[range]);
  const n = days.length;
  const played = days.filter((d) => d.score !== null).map((d) => d.score!);
  const avg = played.length ? played.reduce((a, b) => a + b, 0) / played.length : 0;
  const bars = days.map((d) => ({ score: d.score, date: fmt(d.day) }));
  const showTick = (i: number) => n <= 14 || i % 5 === (n - 1) % 5;
  const chartSub = `${RANGE_LABEL[range]} · one drop per day, out of 15`;
  const totals = data.totals[range];
  const { streak, rank, insights } = data;

  // The strongest and weakest subject over 30 days, among those with answers.
  const rated = data.accuracy.filter((a) => a.byRange["30d"] !== null).sort((a, b) => b.byRange["30d"]! - a.byRange["30d"]!);
  const tldr = rated.length >= 2 && rated[0].byRange["30d"]! - rated.at(-1)!.byRange["30d"]! >= 5
    ? `${rated[0].name} is your superpower. ${rated.at(-1)!.name} is where the next marks are hiding.`
    : rated.length
      ? "Your subjects are close to even. Push the one you practise least."
      : "Not enough answers yet to call it. A few drops and this fills in.";
  const weakest = data.topics.filter((t) => t.status === "weak").sort((a, b) => a.accuracy - b.accuracy)[0];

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
          <ProfileAvatar />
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
            <Tile bg="bg-lime" label="QUESTIONS ANSWERED" value={totals.answered.toLocaleString("en-IN")} sub={`${totals.drops} daily ${totals.drops === 1 ? "drop" : "drops"} · ${RANGE_LABEL[range]}`} />
            <Tile bg="bg-white" tilt="-rotate-1" label="DROP ACCURACY" value={played.length ? `${Math.round((avg / 15) * 100)}%` : "—"} sub={played.length ? `avg ${avg.toFixed(1)} / 15 per drop` : "no drops in this range yet"} />
            <Tile
              bg="bg-orange"
              label="BEST STREAK"
              value={`${streak.best} ${streak.best === 1 ? "day" : "days"}`}
              sub={streak.current >= streak.best && streak.best > 0 ? `current: ${streak.current}. this is your best run.` : `current: ${streak.current}. you're coming for it.`}
            />
            <Tile
              bg="bg-electric text-white"
              tilt="rotate-1"
              label={`${(rank?.district ?? "DISTRICT").toUpperCase()} RANK`}
              value={rank ? `#${rank.rank}` : "—"}
              sub={!rank ? "answer a question to get ranked" : rank.move > 0 ? `up ${rank.move} this week · of ${rank.of}` : rank.move < 0 ? `down ${-rank.move} this week · of ${rank.of}` : `of ${rank.of} this season`}
            />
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
                      <td className="border-b-[1.5px] border-[#E4E0D5] px-4 py-3 font-extrabold">{b.score ?? "no drop"}</td>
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
                    const h = ((b.score ?? 0) / 15) * 100;
                    const hot = hover === i;
                    return (
                      <div key={b.date} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(-1)}>
                        {b.score === null ? (
                          <div className="h-1.5 w-full rounded-full border border-dashed border-zinc-400" />
                        ) : (
                          <div className="w-full rounded-t-[4px] transition-colors duration-100" style={{ height: `${Math.max(h, 1.5)}%`, background: hot ? "#1E3AA8" : "#2F5BFF" }} />
                        )}
                        {hot && (
                          <div className="pointer-events-none absolute left-1/2 z-[3] flex -translate-x-1/2 flex-col items-center rounded-xl bg-ink px-3 py-2 whitespace-nowrap text-white" style={{ bottom: `calc(${h}% + 10px)` }}>
                            <span className="text-xs font-bold text-zinc-300">{b.date}</span>
                            <span className="font-display text-lg font-extrabold">{b.score === null ? "no drop" : `${b.score}/15`}</span>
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
          {data.accuracy.map((s) => {
            const pct = s.byRange[range];
            return (
              <div key={s.name} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[15px]">
                  <span className="font-bold">{s.name}</span>
                  <span className="font-display text-lg font-extrabold">{pct === null ? "—" : `${pct}%`}</span>
                </div>
                <div className="h-[22px] overflow-hidden rounded-md bg-cream">
                  <div className="h-full rounded-r-md" style={{ width: `${pct ?? 0}%`, background: SUBJECT_COLOR[s.name] ?? "#2F5BFF" }} />
                </div>
              </div>
            );
          })}
          <p className="mt-auto rounded-[18px] bg-cream px-4 py-3.5 text-[15px] leading-normal">
            <span className="font-serif text-xl italic">tl;dr </span>{tldr}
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
            {data.heatmap.map((w) => (
              <HeatRow key={w.week} week={fmt(w.week)} counts={w.counts} />
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-600">
            <span>fewer</span>
            {HEAT.map((c) => <span key={c} className="h-3.5 w-[22px] rounded" style={{ background: c }} />)}
            <span>more</span>
          </div>
        </figure>

        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4">
          <Insight
            bg="bg-lilac"
            label="YOU PEAK AT"
            value={insights.peak?.label ?? "—"}
            text={insights.peak ? `You get ${insights.peak.accuracy}% right in this window. Put your hardest topics here.` : "Answer a few more questions and your best time of day shows up here."}
          />
          <Insight
            bg="bg-white"
            tilt="-rotate-1"
            label="SPEED"
            value={insights.secPerQ ? `${insights.secPerQ} s / Q` : "—"}
            text={!insights.secPerQ ? "Finish a daily drop to see your pace." : insights.secPerQ <= 40 ? "Inside the drop's pace of 40 s a question." : "Slower than the drop's 40 s a question. Speed rounds help."}
          />
          <Insight
            bg="bg-pink"
            label="LEFT BLANK IN MOCKS"
            value={String(insights.mockSkips)}
            text={insights.mockSkips ? "this month. When you're unsure, a blank beats a guess: a wrong answer costs a quarter mark." : "this month. Skip when unsure: a wrong answer costs a quarter mark."}
          />
        </div>
      </section>

      <section className="page-wrap pt-6 pb-20">
        <div className={CARD}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-[28px] font-extrabold tracking-[-0.03em]">Topic by topic</h2>
            {weakest && <Link href={practiceLink(weakest.key)} className="text-sm font-extrabold underline underline-offset-[3px]">practise {weakest.name} →</Link>}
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
                {data.topics.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center font-semibold text-zinc-600">Answer some questions and your topics show up here.</td>
                  </tr>
                )}
                {data.topics.map((t) => {
                  const st = STATUS[t.status as TopicStatus];
                  return (
                    <tr key={`${t.key ?? ""}-${t.name}`} className="[&>td]:border-b-[1.5px] [&>td]:border-[#E4E0D5] [&>td]:px-4 [&>td]:py-3.5 [&>td]:whitespace-nowrap">
                      <td className="font-extrabold"><Link href={practiceLink(t.key)} className="hover:underline">{t.name}</Link></td>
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
        <p className="mt-4 text-[13px] text-zinc-600">Topics show the last 30 days. &ldquo;Vs last month&rdquo; compares with the 30 days before that.</p>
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

function HeatRow({ week, counts }: { week: string; counts: (number | null)[] }) {
  return (
    <>
      <span className="text-[11px] leading-[1.1] font-bold text-zinc-600">{week.replace(" ", " ")}</span>
      {counts.map((v, di) => {
        const future = v === null;
        const lvl = !v ? 0 : v <= 5 ? 1 : v <= 15 ? 2 : v <= 30 ? 3 : 4;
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
