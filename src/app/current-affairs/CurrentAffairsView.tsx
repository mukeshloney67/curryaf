"use client";

import Link from "next/link";
import { useState } from "react";
import { Breadcrumb, SiteFooter, SiteNav } from "@/components/site";
import { ArrowCircle, ArrowUpRight, Chinu, Grain } from "@/components/ui";
import { CA_CATEGORY_COLORS } from "@/data/sample";
import { useApi } from "@/lib/api";
import { setQuery, WithQuery } from "@/lib/query";
import type { CurrentAffairs, DistrictRow, League } from "@/lib/types";
import { priceText, usePlan, usePublic } from "@/lib/user";

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
/** The quiz takes up to this many of the newest questions (the server's practice size). */
const QUIZ_SIZE = 20;

/** "2026-12-03" → its parts, read as a calendar date (no time zone shifts). */
function parts(day: string) {
  const d = new Date(`${day}T00:00:00Z`);
  return { num: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear(), dow: d.getUTCDay() };
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function CurrentAffairsView() {
  return <WithQuery>{(query) => <CA asked={query.get("day")} />}</WithQuery>;
}

function CA({ asked }: { asked: string | null }) {
  const valid = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : null;
  // While another day loads, the last one stays on screen rather than flashing empty.
  const { data } = useApi<CurrentAffairs>(`/api/current-affairs${valid ? `?day=${valid}` : ""}`, { keepPreviousData: true });
  const [cat, setCat] = useState("All");
  const day = data?.day ?? valid;
  const p = day ? parts(day) : null;
  const isToday = !!data && data.day === data.today;
  const cats = data ? ["All", ...new Set(data.stories.map((s) => s.cat))] : ["All"];
  const shownCat = cats.includes(cat) ? cat : "All";
  const stories = !data ? [] : shownCat === "All" ? data.stories : data.stories.filter((s) => s.cat === shownCat);
  const quizN = Math.min(QUIZ_SIZE, data?.quizQuestions ?? 0);

  const pickDay = (d: string) => {
    setCat("All");
    setQuery("day", data && d === data.today ? null : d);
  };

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav active="Current Affairs" />

      <header className="relative overflow-hidden border-b-[3px] border-ink bg-orange">
        <Grain id="grain-ca" />
        <div className="page-wrap relative flex flex-wrap items-end justify-between gap-8 pt-9 pb-10">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-1.5">
            <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Current Affairs" }, { label: p ? `${p.num} ${cap(MONTHS[p.month]).slice(0, 3)} ${p.year}` : "today" }]} />
            <h1 className="mt-2 flex flex-wrap items-baseline gap-x-[18px]" aria-busy={!data}>
              <span className="font-display text-[clamp(140px,17vw,250px)] leading-[0.78] font-extrabold tracking-[-0.08em]">{p ? p.num : "··"}</span>
              <span className="flex flex-col">
                <span className="font-serif text-[clamp(56px,6.5vw,96px)] leading-[0.9] font-normal italic">{p ? MONTHS[p.month] : "today"}</span>
                <span className="font-display text-[22px] font-extrabold tracking-[-0.01em]">current affairs{p ? ` · ${WEEKDAYS[p.dow]}` : ""}</span>
              </span>
            </h1>
            <div className="mt-[22px] flex flex-wrap gap-2" role="group" aria-label="Pick a day">
              {data?.days.map((d) => {
                const on = data.day === d.day;
                const dp = parts(d.day);
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => pickDay(d.day)}
                    aria-pressed={on}
                    aria-label={`${WEEKDAYS[dp.dow]} ${dp.num} ${MONTHS[dp.month]}${d.filled ? "" : ", nothing posted"}`}
                    className={`relative flex w-16 cursor-pointer flex-col items-center gap-0.5 rounded-[18px] border-[3px] border-ink py-2 ${on ? "-rotate-3 bg-ink text-lime" : d.filled ? "bg-white text-ink shadow-hard-sm" : "border-dashed bg-white/60 text-ink"}`}
                  >
                    <span className="text-[11px] font-extrabold tracking-[0.1em]">{DOW[dp.dow]}</span>
                    <span className="font-display text-[26px] leading-none font-extrabold">{dp.num}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {quizN > 0 ? (
            <Link href="/quiz?mode=practice&set=ca" className="relative flex min-w-0 flex-[0_1_380px] -rotate-[1.5deg] flex-col gap-2.5 rounded-[30px] border-[3px] border-ink bg-ink px-6 pt-6 pb-[22px] text-white shadow-[6px_6px_0_#D4FF3F]">
              <Chinu width={78} fill="#D4FF3F" decorative className="anim-wiggle absolute -top-[42px] -right-[18px]" />
              <span className="text-xs font-extrabold tracking-[0.14em] text-lime">READ IT, THEN PROVE IT</span>
              <span className="font-display text-[46px] leading-none font-extrabold tracking-[-0.05em]">the CA quiz</span>
              <span className="text-[15px] text-zinc-300">{quizN} of the newest current affairs questions · no timer</span>
              <span className="mt-1.5 flex h-[50px] items-center gap-2.5 self-start rounded-full bg-lime pr-1.5 pl-[18px] font-display text-lg font-extrabold text-ink">
                start <ArrowCircle size={38} />
              </span>
            </Link>
          ) : (
            <div className="relative flex min-w-0 flex-[0_1_380px] -rotate-[1.5deg] flex-col gap-2.5 rounded-[30px] border-[3px] border-ink bg-ink px-6 pt-6 pb-[22px] text-white">
              <span className="text-xs font-extrabold tracking-[0.14em] text-lime">READ IT, THEN PROVE IT</span>
              <span className="font-display text-[46px] leading-none font-extrabold tracking-[-0.05em]">the CA quiz</span>
              <span className="text-[15px] text-zinc-300">{data ? "Opens once the first current affairs questions are in." : "…"}</span>
            </div>
          )}
        </div>
      </header>

      <div className="page-wrap flex flex-wrap items-start gap-9 pt-10 pb-20">
        <main className="flex min-w-0 flex-[999_1_600px] flex-col gap-[22px]">
          {cats.length > 2 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              {cats.map((label) => {
                const on = shownCat === label;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setCat(label)}
                    aria-pressed={on}
                    className="min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-[15px] font-extrabold"
                    style={on ? { background: "#0B0B0F", color: "#FFFFFF" } : { background: CA_CATEGORY_COLORS[label] ?? "#FFFFFF" }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {!data && <p className="font-serif text-[30px] italic" aria-busy="true">loading the day&apos;s stories…</p>}
          {data && stories.length === 0 && (
            <div className="anim-in flex flex-col items-start gap-3 rounded-[28px] border-[3px] border-dashed border-ink bg-white px-6 py-[26px]" aria-live="polite">
              <p className="font-serif text-[30px] leading-tight italic">
                {isToday ? "today's stories aren't up yet. check back later today." : `nothing was posted for ${p!.num} ${MONTHS[p!.month]}.`}
              </p>
              {!isToday && (
                <button type="button" onClick={() => pickDay(data.today)} className="min-h-11 cursor-pointer rounded-full bg-ink px-[18px] text-[15px] font-extrabold text-lime">
                  back to today
                </button>
              )}
            </div>
          )}

          {stories.map((s, i) => (
            <article key={s.id} className="flex items-start gap-5 rounded-[28px] border-[3px] border-ink bg-white px-6 py-[22px] shadow-hard">
              <span className="outline-num shrink-0 font-display text-[64px] leading-[0.85] font-extrabold tracking-[-0.06em]">{String(i + 1).padStart(2, "0")}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <span className="self-start rounded-full border-2 border-ink px-2.5 py-[3px] text-xs font-extrabold tracking-[0.1em]" style={{ background: CA_CATEGORY_COLORS[s.cat] ?? "#FFFFFF" }}>{s.cat}</span>
                <h2 className="font-display text-[26px] leading-[1.08] font-extrabold tracking-[-0.03em]">{s.headline}</h2>
                <p className="text-base leading-[1.55] whitespace-pre-line text-zinc-700">{s.summary}</p>
                <div className="flex flex-wrap items-center gap-2.5 rounded-2xl bg-cream px-3.5 py-2.5">
                  <span className="font-serif text-xl leading-none italic">exam angle</span>
                  <span className="min-w-[200px] flex-1 text-sm font-semibold">{s.angle}</span>
                </div>
              </div>
            </article>
          ))}

          {quizN > 0 && data && data.stories.length > 0 && (
            <Link href="/quiz?mode=practice&set=ca" className="flex items-center justify-between gap-4 rounded-[28px] border-[3px] border-ink bg-lime px-[26px] py-[22px] shadow-hard">
              <span className="flex flex-col">
                <span className="font-serif text-[30px] leading-none italic">{data.stories.length > 1 ? `read all ${data.stories.length}?` : "read it?"}</span>
                <span className="font-display text-[34px] leading-[1.05] font-extrabold tracking-[-0.04em]">now prove it.</span>
              </span>
              <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-ink text-lime"><ArrowUpRight size={28} /></span>
            </Link>
          )}
        </main>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-[22px]">
          <div className="flex flex-col gap-3 rounded-[28px] border-[3px] border-ink bg-pink p-[22px]">
            <h2 className="font-serif text-4xl leading-none font-normal italic">one-liners</h2>
            <p className="text-sm font-semibold">
              {!data ? "…" : data.oneLiners.length ? `${isToday ? "Today's" : "The day's"} facts in a single line each, for last-minute revision.` : isToday ? "Today's one-liners aren't up yet." : "No one-liners for this day."}
            </p>
            {data && data.oneLiners.length > 0 && (
              <ol className="flex flex-col gap-2">
                {data.oneLiners.map((o, i) => (
                  <li key={i} className="rounded-[14px] border-2 border-ink bg-white px-3 py-[9px] text-sm leading-[1.4] font-semibold">{o}</li>
                ))}
              </ol>
            )}
          </div>

          <MonthPdf today={data?.today ?? null} />
          <LeagueTop3 />
        </aside>
      </div>

      <SiteFooter />
    </div>
  );
}

/** The month's stories and one-liners as one printable page: Pro. */
function MonthPdf({ today }: { today: string | null }) {
  const [plan] = usePlan();
  const info = usePublic();
  const month = today ? cap(MONTHS[parts(today).month]) : "This month";
  const pro = plan.tier === "pro";
  const price = info?.prices.pro_month;
  return (
    <div className="relative flex flex-col gap-2.5 rounded-[28px] bg-ink p-[22px] text-white">
      <span className="absolute -top-3.5 right-[18px] rotate-6 rounded-full border-[3px] border-ink bg-lime px-3 py-[3px] font-display text-[15px] font-extrabold text-ink">PRO</span>
      <h2 className="flex items-baseline gap-2">
        <span className="font-display text-[34px] font-extrabold tracking-[-0.04em]">{month}</span>
        <span className="font-serif text-[32px] font-normal text-lime italic">PDF</span>
      </h2>
      <p className="text-sm leading-normal text-zinc-300">The whole month&apos;s current affairs and one-liners in one printable file.</p>
      {pro ? (
        <Link href="/current-affairs/month" className="mt-1 flex min-h-11 items-center self-start rounded-full bg-lime px-[18px] text-sm font-extrabold text-ink">open this month&apos;s PDF</Link>
      ) : (
        <Link href="/pricing" className="mt-1 flex min-h-11 items-center self-start rounded-full border-2 border-white px-[18px] text-sm font-bold">
          {price ? `Get Pro · ${priceText(price)} a month` : "see Pro"}
        </Link>
      )}
    </div>
  );
}

function LeagueTop3() {
  const { data } = useApi<League>("/api/league?view=districts");
  const top = ((data?.rows ?? []) as DistrictRow[]).slice(0, 3);
  const started = top.some((d) => d.aura > 0);
  return (
    <Link href="/league" className="flex flex-col gap-3 rounded-[28px] border-[3px] border-ink bg-electric p-[22px] text-white">
      <h2 className="font-serif text-[32px] leading-none font-normal italic">district league</h2>
      {!data && <span className="text-sm text-mist">…</span>}
      {data && !started && <span className="text-sm font-semibold">The season&apos;s just started. Every right answer counts for your district.</span>}
      {started && top.map((d) => (
        <div key={d.name} className="flex items-center gap-3 rounded-[14px] bg-white/12 px-3 py-2">
          <span className="w-[26px] font-display text-2xl font-extrabold">{d.rank}</span>
          <span className="flex-1 font-bold">{d.name}</span>
          <span className="text-[13px] font-semibold text-mist">{d.aura.toLocaleString("en-IN")} avg aura</span>
        </div>
      ))}
      {data && <span className="text-xs text-mist">Season {data.season.n} · {data.season.daysLeft <= 1 ? "ends today" : `${data.season.daysLeft} days left`} · see all →</span>}
    </Link>
  );
}
