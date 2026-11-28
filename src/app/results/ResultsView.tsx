"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteFooter } from "@/components/site";
import { toast } from "@/components/toast";
import { ArrowCircle, Burst, Chinu, Grain, Logo } from "@/components/ui";
import { answerOf, DAILY_SET } from "@/data/bank";
import { REVIEW, type ReviewRow } from "@/data/sample";
import { downloadBlob } from "@/lib/download";
import { useDailyAttempt, type DailyAttempt } from "@/lib/progress";
import { practiceHref } from "@/lib/query";
import { useStored } from "@/lib/store";
import { usePrefs, useProfile } from "@/lib/user";
import { drawStory, STORY_FILE } from "./storyImage";

const FIRST_ROWS = 10; // How many answers show before "show all".
const BADGE = { ok: ["correct", "#D4FF3F"], bad: ["wrong", "#FF8AD1"], skip: ["skipped", "#FFFFFF"] } as const;
const KEYS = ["a", "b", "c", "d"];

type Filter = "all" | ReviewRow["status"];

/** One review row per daily drop question, from what the student actually picked. */
function reviewOf(attempt: DailyAttempt): ReviewRow[] {
  return DAILY_SET.map((q, i) => {
    const pick = attempt.picks[i] ?? "skip";
    const status = pick === "skip" ? "skip" : pick === q.correct ? "ok" : "bad";
    return {
      tag: q.tag,
      q: q.text,
      yours: pick === "skip" ? "skipped" : q.opts[KEYS.indexOf(pick)],
      status,
      ...(status === "ok" ? {} : { answer: answerOf(q), why: q.why }),
    };
  });
}

/** The subject area with the most misses, for the "focus next" card. */
function weakestArea(rows: ReviewRow[]) {
  const misses = new Map<string, number>();
  for (const r of rows) if (r.status !== "ok") misses.set(r.tag, (misses.get(r.tag) ?? 0) + 1);
  const [tag, count] = [...misses].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (!tag) return null;
  const [subject, area] = tag.split(" · ");
  const name = area.charAt(0) + area.slice(1).toLowerCase();
  return { name, subject: subject === "STATIC GK" ? "Static GK" : "J&K GK", count: count!, href: practiceHref(name, subject === "STATIC GK" ? "static" : undefined) };
}

function verdictFor(ratio: number): [headline: string, sticker: string] {
  if (ratio >= 0.8) return ["you ate.", "no crumbs"];
  if (ratio >= 0.6) return ["solid.", "respectable"];
  if (ratio >= 0.4) return ["mid.", "run it back"];
  return ["oof.", "we move"];
}

/** A calendar event that repeats every morning, so the reminder works without accounts. */
function reminderFile() {
  const now = new Date();
  const day = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CurryAF//Daily drop//EN",
    "BEGIN:VEVENT", "UID:daily-drop@curryaf", `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T070000`, "DURATION:PT15M", "RRULE:FREQ=DAILY",
    "SUMMARY:CurryAF daily drop", `DESCRIPTION:Keep the streak: ${window.location.origin}/quiz`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:CurryAF daily drop", "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return new Blob([lines.join("\r\n") + "\r\n"], { type: "text/calendar" });
}

export default function ResultsView() {
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState(false);
  const [reminder, setReminder] = useStored("remind-7am", false);
  const [, setPrefs] = usePrefs();
  const [profile] = useProfile();
  const [attempt] = useDailyAttempt();

  const review = attempt ? reviewOf(attempt) : REVIEW;
  const count = (status: ReviewRow["status"]) => review.filter((r) => r.status === status).length;
  const total = review.length;
  const score = count("ok");
  const wrong = count("bad");
  const skipped = count("skip");
  const [headline, sticker] = verdictFor(score / total);
  const seconds = attempt?.seconds ?? 8 * 60 + 14;
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const gain = attempt ? `${attempt.aura >= 0 ? "+" : ""}${attempt.aura}` : "+150";
  const shareText = `I scored ${score}/${total} on today's CurryAF daily drop. Beat me?`;
  const focus = weakestArea(review);

  const tabs: [Filter, string][] = [["all", `All ${total}`], ["bad", `Wrong ${wrong}`], ["skip", `Skipped ${skipped}`], ["ok", `Correct ${score}`]];
  const matching = review.map((r, i) => ({ ...r, num: String(i + 1).padStart(2, "0") })).filter((r) => filter === "all" || r.status === filter);
  const rows = filter === "all" && !expanded ? matching.slice(0, FIRST_ROWS) : matching;

  const stats = [
    { label: "SRINAGAR LEAGUE", value: <><span className="text-[26px] line-through opacity-75">#4</span> #3</>, sub: "You climbed a spot", cls: "bg-electric text-white -rotate-[1.5deg]" },
    { label: "STREAK", value: "8 days", sub: "Personal best", cls: "bg-orange text-ink rotate-1" },
    { label: "ACCURACY", value: `${Math.round((score / total) * 100)}%`, sub: `${wrong} wrong · ${skipped} skipped`, cls: "bg-lilac text-ink -rotate-[0.5deg]" },
    { label: "TIME", value: time, sub: `${Math.round(seconds / total)} sec per question`, cls: "bg-white text-ink rotate-[1.5deg]" },
  ];

  const league = [
    { rank: 1, name: "[Student]", xp: "[XP]" },
    { rank: 2, name: "[Student]", xp: "[XP]" },
    { rank: 3, name: `${profile.name} (you)`, xp: `${gain} today`, me: true },
    { rank: 4, name: "[Student]", xp: "[XP]" },
    { rank: 5, name: "[Student]", xp: "[XP]" },
  ];

  async function saveImage(message: string) {
    try {
      downloadBlob(await drawStory(score, total), STORY_FILE);
      toast(message);
    } catch {
      toast("couldn't make the image in this browser. a screenshot works too.");
    }
  }

  async function shareStory() {
    try {
      const file = new File([await drawStory(score, total)], STORY_FILE, { type: "image/png" });
      // Phones can hand the picture straight to Instagram. Desktops can't, so it gets saved.
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText });
        return;
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return; // They closed the share sheet.
    }
    await saveImage("image saved. add it to your Instagram story.");
  }

  function shareWhatsApp() {
    const text = `${shareText} ${window.location.origin}/quiz`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  function toggleReminder() {
    const on = !reminder;
    setReminder(on);
    setPrefs((p) => ({ ...p, drop: on, time: on ? "7:00 AM" : p.time }));
    if (on) {
      downloadBlob(reminderFile(), "curryaf-reminder.ics");
      toast("calendar file saved. open it to get a nudge every day at 7 AM.");
    } else toast("reminder off. delete the event from your calendar too.");
  }

  return (
    <div className="overflow-x-hidden bg-ink text-white">
      <section className="relative overflow-hidden">
        <Grain id="grain-results" opacity={0.08} light />
        <div className="page-wrap relative pt-6 pb-20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Logo size={24} />
            <span className="text-[13px] font-extrabold tracking-[0.16em] text-zinc-300">DAILY DROP · 27 NOV · RECAP</span>
            <Link href="/dashboard" className="flex min-h-11 items-center rounded-full border-2 border-white px-[18px] text-sm font-bold">back to home</Link>
          </div>

          {!attempt && (
            <p className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[20px] border-2 border-dashed border-zinc-600 px-4 py-3 text-sm font-bold text-zinc-200">
              This is a sample recap. Play today&apos;s drop to see your own.
              <Link href="/quiz" className="flex min-h-11 items-center rounded-full bg-lime px-4 font-extrabold text-ink">play the daily drop</Link>
            </p>
          )}

          <div className="mt-10 flex flex-wrap items-center justify-between gap-12">
            <div className="relative min-w-0 flex-[1_1_560px]">
              <span className="text-[13px] font-extrabold tracking-[0.16em] text-zinc-400">YOU SCORED</span>
              <div className="mt-1.5 flex flex-wrap items-end">
                <span className="-ml-[0.05em] font-display text-[clamp(220px,27vw,400px)] leading-[0.78] font-extrabold tracking-[-0.09em] text-lime">{score}</span>
                <span className="ml-2.5 font-serif text-[clamp(70px,8vw,120px)] leading-none italic">/{total}</span>
              </div>
              <div className="mt-[18px] flex flex-wrap items-center gap-3.5">
                <h1 className="font-serif text-[clamp(64px,7vw,104px)] leading-[0.9] font-normal italic">{headline}</h1>
                <span className="-rotate-[4deg] rounded-full bg-lime px-3.5 py-1.5 text-base font-extrabold text-ink">{sticker}</span>
              </div>
              <p className="mt-4 max-w-[520px] text-lg leading-normal text-zinc-300">
                {!attempt
                  ? "One better than yesterday, and your best J&K GK score this week."
                  : wrong + skipped === 0
                    ? "Clean sheet. Nothing to fix today."
                    : `${wrong} wrong and ${skipped} skipped. Read the why on each below and tomorrow goes better.`}
              </p>
              <Burst size={150} fill="#FF8AD1" stroke="#FFFFFF" strokeWidth={2.5} spikes={16} inner={39} tilt={12} className="absolute! top-2.5 right-0">
                <span className="font-display text-[40px] leading-none font-extrabold tracking-[-0.04em]">{gain}</span>
                <span className="text-[13px] font-extrabold tracking-[0.12em]">{attempt ? "AURA" : "XP"}</span>
              </Burst>
            </div>

            <div className="flex min-w-0 flex-[0_1_380px] flex-col items-center gap-[22px]">
              <div className="anim-float relative flex h-[444px] w-[250px] flex-col justify-between overflow-hidden rounded-[32px] border-4 border-white bg-lime p-[22px] text-ink shadow-[8px_8px_0_#FF8AD1]" role="img" aria-label={`Story preview: ${score} out of ${total} on day 8`}>
                <span className="text-[11px] font-extrabold tracking-[0.14em]">CURRYAF · DAY 08</span>
                <span className="flex flex-col">
                  <span className="font-display text-[120px] leading-[0.8] font-extrabold tracking-[-0.08em]">{score}</span>
                  <span className="font-serif text-[44px] leading-none italic">/{total} today</span>
                </span>
                <span className="flex flex-col gap-1.5">
                  <span className="font-serif text-[34px] leading-none italic">beat me?</span>
                  <span className="self-start rounded-full bg-ink px-3 py-1.5 text-xs font-extrabold text-lime">curryaf · [your link]</span>
                </span>
                <Chinu width={70} mood="big" decorative className="absolute top-[120px] right-3.5 rotate-[10deg]" />
              </div>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button type="button" onClick={shareStory} className="h-[52px] cursor-pointer rounded-full border-[3px] border-white bg-pink px-5 text-base font-extrabold text-ink">Instagram story</button>
                <button type="button" onClick={shareWhatsApp} className="h-[52px] cursor-pointer rounded-full border-[3px] border-white bg-lime px-5 text-base font-extrabold text-ink">WhatsApp</button>
                <button type="button" aria-label="Download image" onClick={() => saveImage("image saved.")} className="flex size-[52px] cursor-pointer items-center justify-center rounded-full border-[3px] border-white text-white">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-[60px] grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
            {stats.map((s) => (
              <div key={s.label} className={`flex flex-col gap-1 rounded-[28px] border-[3px] border-white p-5 ${s.cls}`}>
                <span className="text-xs font-extrabold tracking-[0.12em]">{s.label}</span>
                <span className="font-display text-[52px] leading-none font-extrabold tracking-[-0.05em]">{s.value}</span>
                <span className="text-sm font-bold">{s.sub}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-cream text-ink">
        <div className="page-wrap py-20">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
            <h2 className="font-display text-[clamp(44px,6vw,84px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
              <span className="font-serif font-normal tracking-[-0.01em] italic">review</span> your answers
            </h2>
            <div className="flex flex-wrap gap-1.5 rounded-full border-[2.5px] border-ink bg-white p-[5px]" role="group" aria-label="Filter answers">
              {tabs.map(([id, label]) => (
                <button key={id} type="button" onClick={() => setFilter(id)} aria-pressed={filter === id} className={`min-h-[42px] cursor-pointer rounded-full px-4 text-sm font-extrabold ${filter === id ? "bg-ink text-lime" : "text-ink"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {rows.map((r) => {
              const miss = r.status !== "ok";
              const [badge, badgeBg] = BADGE[r.status];
              return (
                <article key={r.num} className={`flex flex-wrap items-start gap-[18px] rounded-[26px] border-[3px] border-ink bg-white px-[22px] py-5 ${miss ? "shadow-hard" : ""}`}>
                  <span className="outline-num w-14 shrink-0 font-display text-[40px] leading-[0.9] font-extrabold tracking-[-0.06em]">{r.num}</span>
                  <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-2">
                    <span className="text-xs font-extrabold tracking-[0.1em] text-zinc-600">{r.tag}</span>
                    <h3 className="font-display text-[21px] leading-[1.15] font-extrabold tracking-[-0.02em]">{r.q}</h3>
                    <div className="flex flex-wrap gap-2 text-sm font-bold">
                      <span className={`rounded-full border-2 border-ink px-3 py-1 ${r.status === "bad" ? "bg-pink line-through" : r.status === "skip" ? "bg-cream" : "bg-lime"}`}>you: {r.yours}</span>
                      {miss && <span className="rounded-full border-2 border-ink bg-lime px-3 py-1">answer: {r.answer}</span>}
                    </div>
                    {miss && (
                      <p className="mt-0.5 text-[15px] leading-normal"><span className="font-serif text-xl italic">why: </span>{r.why}</p>
                    )}
                  </div>
                  <span className="self-center rounded-full border-[2.5px] border-ink px-3.5 py-1.5 font-display text-lg font-extrabold" style={{ background: badgeBg, transform: `rotate(${r.status === "ok" ? -2 : 3}deg)` }}>{badge}</span>
                </article>
              );
            })}
          </div>
          {filter === "all" && (
            <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="mt-5 h-[52px] cursor-pointer rounded-full border-[2.5px] border-ink px-6 text-base font-extrabold text-ink">
              {expanded ? "show less" : `show all ${total}`}
            </button>
          )}
        </div>
      </section>

      <section className="bg-cream pb-[90px] text-ink">
        <div className="page-wrap flex flex-wrap gap-5">
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-3 rounded-[34px] border-[3px] border-ink bg-pink p-[30px] shadow-hard-lg">
            <span className="text-xs font-extrabold tracking-[0.14em]">FOCUS NEXT</span>
            <h2 className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-display text-[52px] leading-none font-extrabold tracking-[-0.05em]">{!attempt ? "J&K polity" : (focus?.name ?? "clean sheet")}</span>
              <span className="font-serif text-[44px] leading-none font-normal italic">{!attempt ? "& places" : (focus?.subject ?? "today")}</span>
            </h2>
            <p className="text-base leading-normal font-medium">
              {!attempt
                ? "Both misses today were dates and districts. A 10-question set on these will fix it."
                : focus
                  ? `${focus.count} ${focus.count === 1 ? "miss" : "misses"} here today. A practice set will fix it.`
                  : "No misses to chase. Keep the streak warm with a practice set."}
            </p>
            <Link href={!attempt ? practiceHref("J&K polity & places") : (focus?.href ?? "/quiz?mode=practice")} className="mt-2 flex h-14 items-center gap-3 self-start rounded-full bg-ink pr-[7px] pl-[22px] font-display text-[19px] font-extrabold text-lime">
              {attempt && !focus ? "practise anyway" : "practise these"} <ArrowCircle size={42} bg="#D4FF3F" color="#0B0B0F" />
            </Link>
          </div>
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-2.5 rounded-[34px] border-[3px] border-ink bg-electric p-[30px] text-white shadow-hard-lg">
            <h2 className="mb-1.5 font-serif text-[40px] leading-none font-normal italic">Srinagar this week</h2>
            {league.map((l) => (
              <div key={l.rank} className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${l.me ? "-rotate-[1.5deg] border-[2.5px] border-ink bg-lime text-ink" : "bg-white/12"}`}>
                <span className="w-[34px] font-display text-2xl font-extrabold">{l.rank}</span>
                <span className="flex-1 font-bold">{l.name}</span>
                <span className="text-sm font-bold">{l.xp}</span>
              </div>
            ))}
            <span className="text-xs text-mist">Sample standings shown for design.</span>
          </div>
        </div>
      </section>

      <section className="bg-ink">
        <div className="page-wrap flex flex-col items-center gap-3 py-[90px] text-center">
          <span className="font-serif text-[clamp(36px,4vw,56px)] leading-none italic">the next drop lands tomorrow morning.</span>
          <span className="font-display text-[clamp(90px,13vw,200px)] leading-[0.85] font-extrabold tracking-[-0.07em] text-lime">keep the streak.</span>
          <button type="button" aria-pressed={reminder} onClick={toggleReminder} className="mt-5 h-16 cursor-pointer rounded-full bg-white px-7 font-display text-xl font-extrabold text-ink shadow-[5px_5px_0_#FF8AD1]">
            {reminder ? "reminder set for 7 AM ✓" : "remind me at 7 AM"}
          </button>
        </div>
      </section>

      <SiteFooter bordered />
    </div>
  );
}
