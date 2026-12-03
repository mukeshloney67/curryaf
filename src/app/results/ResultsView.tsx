"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import Gate from "@/components/Gate";
import { SiteFooter } from "@/components/site";
import { toast } from "@/components/toast";
import { ArrowCircle, Burst, Chinu, Grain, Logo } from "@/components/ui";
import { useApi } from "@/lib/api";
import { downloadBlob } from "@/lib/download";
import { practiceHref } from "@/lib/query";
import type { LatestDaily } from "@/lib/types";
import { usePrefs } from "@/lib/user";
import { drawStory, STORY_FILE } from "./storyImage";

const FIRST_ROWS = 10; // How many answers show before "show all".
const BADGE = { ok: ["correct", "#D4FF3F"], bad: ["wrong", "#FF8AD1"], skip: ["skipped", "#FFFFFF"] } as const;

type Drop = NonNullable<LatestDaily["drop"]>;
type ReviewRow = Drop["rows"][number];
type Filter = "all" | ReviewRow["status"];

const noSub = () => () => {};

/** The topic with the most misses, for the "focus next" card. */
function weakestTopic(rows: ReviewRow[]) {
  const misses = new Map<string, { n: number; row: ReviewRow }>();
  for (const r of rows) {
    if (r.status === "ok") continue;
    const k = r.topicKey ?? r.topic;
    misses.set(k, { n: (misses.get(k)?.n ?? 0) + 1, row: r });
  }
  const best = [...misses.values()].sort((a, b) => b.n - a.n)[0];
  if (!best) return null;
  const { row, n } = best;
  const set = row.area === "static" ? "static" : undefined;
  const subject = row.area === "static" ? "Static GK" : row.area === "ca" ? "Current affairs" : "J&K GK";
  return { name: row.topic, subject, count: n, href: row.area === "ca" ? "/current-affairs" : practiceHref(row.topic, set) };
}

function verdictFor(ratio: number): [headline: string, sticker: string] {
  if (ratio >= 0.8) return ["you ate.", "no crumbs"];
  if (ratio >= 0.6) return ["solid.", "respectable"];
  if (ratio >= 0.4) return ["mid.", "run it back"];
  return ["oof.", "we move"];
}

/** A calendar event that repeats every morning at 7, so the reminder works without notifications. */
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

const LOADING = <div className="min-h-screen bg-ink" aria-busy="true" />;

export default function ResultsView() {
  return <Gate fallback={LOADING}>{(me) => <Results first={me.user.name} />}</Gate>;
}

function Results({ first }: { first: string }) {
  const { data } = useApi<LatestDaily>("/api/daily/latest");
  if (!data) return LOADING;
  if (!data.drop) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-ink px-6 text-center text-white">
        <Chinu width={110} mood="small" />
        <h1 className="font-display text-[clamp(40px,6vw,72px)] leading-none font-extrabold tracking-[-0.05em]">no recap yet.</h1>
        <p className="max-w-[460px] text-lg text-zinc-300">Play today&apos;s daily drop and your score, answers and league move show up here.</p>
        <Link href="/quiz" className="flex h-14 items-center gap-3 rounded-full bg-lime pr-[7px] pl-[22px] font-display text-[19px] font-extrabold text-ink">
          play the daily drop <ArrowCircle size={42} />
        </Link>
      </div>
    );
  }
  return <Recap data={data} drop={data.drop} first={first} />;
}

function Recap({ data, drop, first }: { data: LatestDaily; drop: Drop; first: string }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState(false);
  const [added, setAdded] = useState(false);
  const [, setPrefs] = usePrefs();
  const host = useSyncExternalStore(noSub, () => window.location.host, () => "curryaf");

  const review = drop.rows;
  const count = (status: ReviewRow["status"]) => review.filter((r) => r.status === status).length;
  const total = review.length || 15;
  const score = drop.right;
  const wrong = drop.wrong;
  const skipped = drop.skipped;
  const [headline, sticker] = verdictFor(score / total);
  const seconds = drop.seconds;
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const gain = `${drop.aura >= 0 ? "+" : ""}${drop.aura}`;
  const shareText = `I scored ${score}/${total} on today's CurryAF daily drop. Beat me?`;
  const focus = weakestTopic(review);
  const dayLabel = new Date(`${drop.day}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }).toUpperCase();
  const streak = data.streak;
  const me = data.districtRank;

  const tabs: [Filter, string][] = [["all", `All ${review.length}`], ["bad", `Wrong ${count("bad")}`], ["skip", `Skipped ${count("skip")}`], ["ok", `Correct ${count("ok")}`]];
  const matching = review.map((r, i) => ({ ...r, num: String(i + 1).padStart(2, "0") })).filter((r) => filter === "all" || r.status === filter);
  const rows = filter === "all" && !expanded ? matching.slice(0, FIRST_ROWS) : matching;

  const stats = [
    {
      label: `${data.district.toUpperCase()} LEAGUE`,
      value: me ? (me.move > 0 ? <><span className="text-[26px] line-through opacity-75">#{me.rank + me.move}</span> #{me.rank}</> : `#${me.rank}`) : "—",
      sub: !me ? "Answer a question to join" : me.move > 0 ? `You climbed ${me.move === 1 ? "a spot" : `${me.move} spots`} this week` : me.move < 0 ? "Slipped this week. Get it back" : "Holding your spot this week",
      cls: "bg-electric text-white -rotate-[1.5deg]",
    },
    { label: "STREAK", value: `${streak.current} ${streak.current === 1 ? "day" : "days"}`, sub: streak.current > 0 && streak.current >= streak.best ? "Personal best" : `Best: ${streak.best}`, cls: "bg-orange text-ink rotate-1" },
    { label: "ACCURACY", value: `${Math.round((score / total) * 100)}%`, sub: `${wrong} wrong · ${skipped} skipped`, cls: "bg-lilac text-ink -rotate-[0.5deg]" },
    { label: "TIME", value: time, sub: `${Math.round(seconds / total)} sec per question`, cls: "bg-white text-ink rotate-[1.5deg]" },
  ];

  async function saveImage(message: string) {
    try {
      downloadBlob(await drawStory(score, total, streak.current), STORY_FILE);
      toast(message);
    } catch {
      toast("couldn't make the image in this browser. a screenshot works too.");
    }
  }

  async function shareStory() {
    try {
      const file = new File([await drawStory(score, total, streak.current)], STORY_FILE, { type: "image/png" });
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

  function addReminder() {
    downloadBlob(reminderFile(), "curryaf-reminder.ics");
    void setPrefs((p) => ({ ...p, drop: true, time: "7:00 AM" }));
    setAdded(true);
    toast("calendar file saved. open it to get a nudge every day at 7 AM.");
  }

  return (
    <div className="overflow-x-hidden bg-ink text-white">
      <section className="relative overflow-hidden">
        <Grain id="grain-results" opacity={0.08} light />
        <div className="page-wrap relative pt-6 pb-20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Logo size={24} />
            <span className="text-[13px] font-extrabold tracking-[0.16em] text-zinc-300">DAILY DROP · {dayLabel} · RECAP</span>
            <Link href="/dashboard" className="flex min-h-11 items-center rounded-full border-2 border-white px-[18px] text-sm font-bold">back to home</Link>
          </div>

          {drop.day !== data.today && (
            <p className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[20px] border-2 border-dashed border-zinc-600 px-4 py-3 text-sm font-bold text-zinc-200">
              This is your last drop. Today&apos;s is waiting.
              <Link href="/quiz" className="flex min-h-11 items-center rounded-full bg-lime px-4 font-extrabold text-ink">play today&apos;s drop</Link>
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
                {wrong + skipped === 0
                  ? `Clean sheet, ${first.split(" ")[0] || "you"}. Nothing to fix today.`
                  : `${wrong} wrong and ${skipped} skipped. Read the why on each below and tomorrow goes better.`}
              </p>
              <Burst size={150} fill="#FF8AD1" stroke="#FFFFFF" strokeWidth={2.5} spikes={16} inner={39} tilt={12} className="absolute! top-2.5 right-0">
                <span className="font-display text-[40px] leading-none font-extrabold tracking-[-0.04em]">{gain}</span>
                <span className="text-[13px] font-extrabold tracking-[0.12em]">AURA</span>
              </Burst>
            </div>

            <div className="flex min-w-0 flex-[0_1_380px] flex-col items-center gap-[22px]">
              <div className="anim-float relative flex h-[444px] w-[250px] flex-col justify-between overflow-hidden rounded-[32px] border-4 border-white bg-lime p-[22px] text-ink shadow-[8px_8px_0_#FF8AD1]" role="img" aria-label={`Story preview: ${score} out of ${total} on day ${Math.max(1, streak.current)}`}>
                <span className="text-[11px] font-extrabold tracking-[0.14em]">CURRYAF · DAY {String(Math.max(1, streak.current)).padStart(2, "0")}</span>
                <span className="flex flex-col">
                  <span className="font-display text-[120px] leading-[0.8] font-extrabold tracking-[-0.08em]">{score}</span>
                  <span className="font-serif text-[44px] leading-none italic">/{total} today</span>
                </span>
                <span className="flex flex-col gap-1.5">
                  <span className="font-serif text-[34px] leading-none italic">beat me?</span>
                  <span className="self-start rounded-full bg-ink px-3 py-1.5 text-xs font-extrabold text-lime">{host}</span>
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
          {filter === "all" && review.length > FIRST_ROWS && (
            <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="mt-5 h-[52px] cursor-pointer rounded-full border-[2.5px] border-ink px-6 text-base font-extrabold text-ink">
              {expanded ? "show less" : `show all ${review.length}`}
            </button>
          )}
        </div>
      </section>

      <section className="bg-cream pb-[90px] text-ink">
        <div className="page-wrap flex flex-wrap gap-5">
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-3 rounded-[34px] border-[3px] border-ink bg-pink p-[30px] shadow-hard-lg">
            <span className="text-xs font-extrabold tracking-[0.14em]">FOCUS NEXT</span>
            <h2 className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-display text-[52px] leading-none font-extrabold tracking-[-0.05em]">{focus?.name ?? "clean sheet"}</span>
              <span className="font-serif text-[44px] leading-none font-normal italic">{focus?.subject ?? "today"}</span>
            </h2>
            <p className="text-base leading-normal font-medium">
              {focus
                ? `${focus.count} ${focus.count === 1 ? "miss" : "misses"} here today. ${focus.subject === "Current affairs" ? "This week's current affairs page has it." : "A practice set will fix it."}`
                : "No misses to chase. Keep the streak warm with a practice set."}
            </p>
            <Link href={focus?.href ?? "/quiz?mode=practice"} className="mt-2 flex h-14 items-center gap-3 self-start rounded-full bg-ink pr-[7px] pl-[22px] font-display text-[19px] font-extrabold text-lime">
              {!focus ? "practise anyway" : focus.subject === "Current affairs" ? "read up" : "practise these"} <ArrowCircle size={42} bg="#D4FF3F" color="#0B0B0F" />
            </Link>
          </div>
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-2.5 rounded-[34px] border-[3px] border-ink bg-electric p-[30px] text-white shadow-hard-lg">
            <h2 className="mb-1.5 font-serif text-[40px] leading-none font-normal italic">{data.district} this season</h2>
            {data.around.map((l) => (
              <div key={`${l.rank}-${l.name}`} className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${l.me ? "-rotate-[1.5deg] border-[2.5px] border-ink bg-lime text-ink" : "bg-white/12"}`}>
                <span className="w-[34px] font-display text-2xl font-extrabold">{l.rank}</span>
                <span className="flex-1 font-bold">{l.me ? `${l.name} (you)` : l.name}</span>
                <span className="text-sm font-bold">{l.aura.toLocaleString("en-IN")} aura</span>
              </div>
            ))}
            <Link href="/league?view=students" className="mt-1 text-sm font-extrabold text-mist underline">see the whole district</Link>
          </div>
        </div>
      </section>

      <section className="bg-ink">
        <div className="page-wrap flex flex-col items-center gap-3 py-[90px] text-center">
          <span className="font-serif text-[clamp(36px,4vw,56px)] leading-none italic">the next drop lands tomorrow morning.</span>
          <span className="font-display text-[clamp(90px,13vw,200px)] leading-[0.85] font-extrabold tracking-[-0.07em] text-lime">keep the streak.</span>
          <button type="button" onClick={addReminder} className="mt-5 h-16 cursor-pointer rounded-full bg-white px-7 font-display text-xl font-extrabold text-ink shadow-[5px_5px_0_#FF8AD1]">
            {added ? "added to your calendar ✓" : "remind me at 7 AM"}
          </button>
        </div>
      </section>

      <SiteFooter bordered />
    </div>
  );
}
