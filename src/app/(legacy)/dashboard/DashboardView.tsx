"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Gate from "@/components/Gate";
import ProfileAvatar from "@/components/ProfileAvatar";
import { toast } from "@/components/toast";
import { ArrowCircle, Chinu, Flame, Logo, Sparkle } from "@/components/ui";
import { api, errorText, useApi } from "@/lib/api";
import { practiceHref } from "@/lib/query";
import type { Dashboard } from "@/lib/types";
import { planName, priceText, usePlan, usePublic } from "@/lib/user";
import TopicSearch from "./TopicSearch";

const ICONS = {
  home: "M4 11l8-7 8 7v9h-5v-6h-6v6H4z",
  drop: "M13 2L4 14h7l-1 8 9-12h-7z",
  practice: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5",
  mocks: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M10 2h4",
  pyq: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6",
  league: "M8 4h8v5a4 4 0 0 1-8 0zM12 13v4M8 20h8",
  saved: "M6 3h12v18l-6-4-6 4z",
  stats: "M5 20V10M12 20V4M19 20v-7",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12h2M3 12h2M12 3v2M12 19v2M17 7l1.5-1.5M5.5 18.5L7 17M17 17l1.5 1.5M5.5 5.5L7 7",
};

const SIDE_NAV: [keyof typeof ICONS, string, string][] = [
  ["home", "home", "/dashboard"],
  ["drop", "daily drop", "/quiz"],
  ["practice", "practice", "/jk-gk"],
  ["mocks", "mock tests", "/mock-tests"],
  ["pyq", "PYQs", "/pyq"],
  ["league", "district league", "/league"],
  ["stats", "my stats", "/stats"],
  ["saved", "saved", "/saved"],
  ["settings", "settings", "/profile"],
];

const mistakesHref = (topic: string) => `/quiz?mode=mistakes&topic=${encodeURIComponent(topic)}`;
const QUEST_HREF: Record<string, (q: Dashboard["quests"][number]) => string> = {
  drop: () => "/quiz",
  fix: () => "/quiz?mode=mistakes",
  topic: (q) => ("topic" in q && q.topic ? practiceHref(q.topic) : "/jk-gk"),
};
const BADGE_LOOK = ["-rotate-3 bg-lime", "rotate-2 bg-orange", "bg-pink", "bg-lilac"];
const pad = (n: number) => String(n).padStart(2, "0");

/** Days, hours and minutes until a moment, ticking once a minute. */
function useCountdown(at: string | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const ms = Math.max(0, (at ? Date.parse(at) : now) - now);
  return [Math.floor(ms / 86400_000), Math.floor((ms / 3600_000) % 24), Math.floor((ms / 60_000) % 60)];
}

export default function DashboardView() {
  return <Gate fallback={<div className="min-h-screen bg-ink" aria-busy="true" />}>{(me) => <Home first={me.user.name} />}</Gate>;
}

function Home({ first }: { first: string }) {
  const { data: d, mutate } = useApi<Dashboard>("/api/dashboard");
  const [plan] = usePlan();
  const info = usePublic();
  const [busy, setBusy] = useState(false);
  const [dd, hh, mm] = useCountdown(d?.live?.opensAt);
  if (!d) return <div className="min-h-screen bg-ink" aria-busy="true" />;

  const n = d.quests.filter((q) => q.done).length;
  const seat = !!d.live?.reserved;
  const dateTag = new Date(`${d.today}T12:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }).replace(",", " ·").toUpperCase();
  const week = ["M", "T", "W", "T", "F", "S", "S"];
  const doneDays = week.filter((_, i) => d.week[i]).length;
  const lg = d.league;
  // Podium order: 2nd, 1st, 3rd.
  const podium = [lg.top3[1], lg.top3[0], lg.top3[2]].filter(Boolean);
  const heights: Record<number, number> = { 1: 136, 2: 104, 3: 76 };

  async function reserve() {
    if (!d?.live) return;
    setBusy(true);
    try {
      const live = await api<NonNullable<Dashboard["live"]>>(`/api/mocks/${d.live.id}/seat`, { method: seat ? "DELETE" : "PUT" });
      await mutate({ ...d, live }, { revalidate: false });
      toast(seat ? "seat released. you can reserve again any time before Sunday." : "seat saved. see you Sunday at 11.");
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-ink text-white">
      <header className="border-b-[1.5px] border-zinc-800">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-4 px-[clamp(16px,3vw,36px)] py-4">
          <Logo size={24} />
          <TopicSearch />
          <div className="ml-auto flex items-center gap-2.5">
            <Link href="/stats" className="flex min-h-11 items-center gap-1.5 rounded-full bg-lilac px-3.5 py-2 font-display text-base font-extrabold text-ink"><Sparkle size={16} />{d.aura.toLocaleString("en-IN")} aura</Link>
            <Link href="/stats" className="flex min-h-11 -rotate-3 items-center gap-1 rounded-full bg-orange px-3.5 py-2 font-display text-base font-extrabold text-ink" aria-label={`${d.streak.current} day streak. See your stats.`}><Flame />{d.streak.current}</Link>
            <ProfileAvatar />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px] flex-wrap items-start gap-7 px-[clamp(16px,3vw,36px)] pt-7 pb-[60px]">
        <nav aria-label="Dashboard" className="flex max-w-full flex-[1_1_220px] flex-col gap-1">
          {SIDE_NAV.map(([id, label, href]) => (
            <Link key={id} href={href} aria-current={id === "home" ? "page" : undefined} className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-base font-bold ${id === "home" ? "bg-lime text-ink" : "text-zinc-300 hover:bg-zinc-900"}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[id]} /></svg>
              {label}
            </Link>
          ))}
          <div className="relative mt-[18px] flex -rotate-[1.5deg] flex-col gap-2 rounded-[26px] border-[3px] border-white bg-pink p-[18px] text-ink">
            <span className="absolute -top-3.5 right-3.5 rotate-[8deg] rounded-full border-[3px] border-ink bg-lime px-2.5 py-0.5 font-display text-sm font-extrabold">PRO</span>
            {plan.tier === "free" ? (
              <>
                <span className="font-serif text-[30px] leading-none italic">go pro.</span>
                <span className="text-[13px] leading-[1.45] font-semibold">Every mock, monthly PDFs, unlimited fix-my-Ls. Lowkey worth it.</span>
                <Link href="/pricing" className="mt-1 flex min-h-11 items-center self-start rounded-full bg-ink px-4 text-[13px] font-extrabold text-white">{priceText(info?.prices.pro_month)} / month</Link>
              </>
            ) : (
              <>
                <span className="font-serif text-[30px] leading-none italic">you&apos;re {planName(plan)}.</span>
                <span className="text-[13px] leading-[1.45] font-semibold">Everything in your plan is open. Go farm some aura.</span>
                <Link href="/profile?tab=plan" className="mt-1 flex min-h-11 items-center self-start rounded-full bg-ink px-4 text-[13px] font-extrabold text-white">manage plan</Link>
              </>
            )}
          </div>
        </nav>

        <main className="flex min-w-0 flex-[999_1_640px] flex-col gap-[22px]">
          <div className="relative flex flex-wrap items-end justify-between gap-3.5">
            <h1 className="flex min-w-0 flex-col break-words">
              <span className="font-display text-[clamp(56px,6vw,92px)] leading-[0.88] font-extrabold tracking-[-0.06em]">yo {first.trim().split(" ")[0].toLowerCase() || "you"},</span>
              <span className="font-serif text-[clamp(40px,4.4vw,66px)] leading-none font-normal text-lime italic">it's giving topper era.</span>
            </h1>
            <div className="flex flex-wrap gap-2">
              <span className="rotate-[4deg] rounded-[14px] bg-white px-3 py-1.5 text-sm font-extrabold text-ink">{d.studyDay ? `day ${d.studyDay} of study era` : "day 1 starts now"}</span>
              <span className="-rotate-3 rounded-[14px] border-2 border-white bg-electric px-3 py-1.5 text-sm font-extrabold">{dateTag}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            <div className="relative flex min-h-[320px] min-w-0 flex-[2_1_440px] flex-col gap-3 overflow-hidden rounded-[34px] border-[3px] border-white bg-lime p-[26px] text-ink">
              <span className="flex items-center gap-2 self-start rounded-full bg-ink px-3 py-[7px] text-xs font-extrabold tracking-[0.14em] text-white">
                <span className="anim-pulse block size-2 rounded-full bg-pink" />{d.drop === "new" ? "TODAY'S DROP IS LIVE" : d.drop === "started" ? "YOUR DROP IS WAITING" : "TODAY'S DROP: DONE"}
              </span>
              <h2 className="mt-auto flex flex-wrap items-baseline gap-x-3">
                <span className="font-display text-[clamp(72px,8vw,116px)] leading-[0.82] font-extrabold tracking-[-0.07em]">DAILY</span>
                <span className="font-serif text-[clamp(56px,6vw,88px)] leading-[0.82] font-normal italic">drop</span>
              </h2>
              <div className="flex flex-wrap items-center justify-between gap-3">
                {typeof d.drop === "object" ? (
                  <span className="text-base font-bold">you got <span className="rounded-full bg-ink px-2.5 py-[3px] text-lime">{d.drop.right}/15</span> · next drop at midnight</span>
                ) : (
                  <span className="text-base font-bold">15 Qs · 10 min · <span className="rounded-full bg-ink px-2.5 py-[3px] text-lime">+150 aura</span></span>
                )}
                <Link href={typeof d.drop === "object" ? "/results" : "/quiz"} className="flex h-[62px] items-center gap-3 rounded-full bg-ink pr-2 pl-6 font-display text-[22px] font-extrabold text-white">
                  {d.drop === "new" ? "lock in" : d.drop === "started" ? "keep going" : "see results"} <ArrowCircle size={46} bg="#D4FF3F" color="#0B0B0F" />
                </Link>
              </div>
              <Chinu width={92} mood="big" decorative className="anim-wiggle absolute top-4 right-[18px]" />
            </div>

            <div className="relative flex min-w-0 flex-[1_1_300px] flex-col gap-3 rounded-[34px] border-[3px] border-white bg-white p-6 text-ink">
              <div className="flex items-baseline justify-between">
                <h2 className="font-serif text-4xl leading-none font-normal italic">today's quests</h2>
                <span className="font-display text-xl font-extrabold">{n}/3</span>
              </div>
              <div className="h-3.5 overflow-hidden rounded-full border-[2.5px] border-ink">
                <div className="h-full bg-ink transition-[width] duration-300" style={{ width: `${Math.round((n / 3) * 100)}%` }} />
              </div>
              {d.quests.map((q) => {
                const done = q.done;
                return (
                  <Link key={q.id} href={QUEST_HREF[q.id]?.(q) ?? "/quiz"} aria-label={`${q.label}: ${done ? "done" : `${q.progress} of ${q.of}`}`} className={`flex min-h-14 w-full items-center gap-3 rounded-[18px] border-[2.5px] border-ink py-2 pr-3.5 pl-2.5 text-left text-ink ${done ? "bg-lime" : "bg-white shadow-hard-sm"}`}>
                    <span className={`flex size-7 shrink-0 items-center justify-center rounded-[9px] border-[2.5px] border-ink ${done ? "bg-white" : ""}`}>
                      {done && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0B0B0F" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
                    </span>
                    <span className={`flex-1 text-[15px] font-bold ${done ? "line-through" : ""}`}>
                      {q.label}
                      {!done && q.of > 1 && q.progress > 0 && <span className="ml-1.5 text-[13px] text-zinc-600">{q.progress}/{q.of}</span>}
                    </span>
                    <span className="font-display text-[15px] font-extrabold whitespace-nowrap">{q.reward}</span>
                  </Link>
                );
              })}
              {n === 3 && (
                <span className="anim-pop absolute -right-2.5 -bottom-[18px] rounded-2xl border-[3px] border-ink bg-pink px-3.5 py-2 font-display text-[17px] font-extrabold shadow-[4px_4px_0_#0B0B0F]">main character energy.</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            <Link href="/stats" className="flex min-w-0 flex-[1_1_260px] -rotate-1 flex-col gap-2.5 rounded-[32px] border-[3px] border-white bg-orange p-[22px] text-ink">
              <span className="font-serif text-[28px] leading-none italic">on fire</span>
              <span className="flex items-baseline gap-2">
                <span className="font-display text-[84px] leading-[0.85] font-extrabold tracking-[-0.07em]">{d.streak.current}</span>
                <span className="text-lg font-extrabold">day streak</span>
              </span>
              <div className="grid grid-cols-7 gap-[5px]" role="img" aria-label={`Practised ${doneDays} of 7 days this week`}>
                {week.map((l, i) => (
                  <span key={i} className={`flex h-[30px] items-center justify-center rounded-[9px] text-xs font-extrabold ${d.week[i] ? "bg-ink text-orange" : "border-2 border-dashed border-ink"}`}>{l}</span>
                ))}
              </div>
              <span className="text-[13px] font-bold">{d.streak.current ? "don't break the chain, bestie." : "one drop today starts the chain."}</span>
            </Link>

            <Link href="/stats" className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5 rounded-[32px] border-[3px] border-white bg-lilac p-[22px] text-ink">
              <span className="font-serif text-[28px] leading-none italic">aura level</span>
              <span className="font-display text-[84px] leading-[0.85] font-extrabold tracking-[-0.07em]">{pad(d.level.level)}</span>
              <div className="h-3.5 overflow-hidden rounded-full border-[2.5px] border-ink bg-white"><div className="h-full bg-ink" style={{ width: `${d.level.pct}%` }} /></div>
              <span className="text-[13px] font-bold">{d.level.toNext} aura to level {d.level.level + 1}</span>
              <div className="flex flex-wrap gap-1.5">
                {d.badges.map((b, i) => (
                  <span key={b.id} title={b.how} className={`rounded-full border-2 border-ink px-2.5 py-[3px] text-xs font-extrabold ${b.earned ? BADGE_LOOK[i % BADGE_LOOK.length] : "border-dashed"}`}>
                    {b.label}{!b.earned && " · locked"}
                  </span>
                ))}
              </div>
            </Link>

            <div className="flex min-w-0 flex-[1_1_260px] rotate-1 flex-col gap-1.5 rounded-[32px] border-[3px] border-white bg-pink p-[22px] text-ink">
              <span className="font-serif text-[28px] leading-none italic">{d.countdown.exam} exam in</span>
              {d.countdown.days !== null ? (
                <>
                  <span className="font-display text-[84px] leading-[0.9] font-extrabold tracking-[-0.07em]">{d.countdown.days}</span>
                  <span className="text-lg font-extrabold">{d.countdown.days === 1 ? "day" : "days"}</span>
                  <span className="mt-auto text-[13px] font-bold">{d.countdown.days <= 14 ? "final stretch. revise your Ls." : "not cooked yet. keep stacking Ws."}</span>
                  <span className="text-[11px] font-semibold">Date from the official JKSSB notification.</span>
                </>
              ) : (
                <>
                  <span className="font-display text-[52px] leading-[0.95] font-extrabold tracking-[-0.05em]">date TBA</span>
                  <span className="mt-auto text-[13px] font-bold">JKSSB hasn&apos;t announced it yet. The countdown starts the day they do.</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            <Link href="/league" className="flex min-w-0 flex-[1_1_340px] flex-col gap-2 overflow-hidden rounded-[32px] border-[3px] border-white bg-electric px-[22px] pt-[22px]">
              <span className="font-serif text-[32px] leading-none italic">district league</span>
              <span className="text-sm font-semibold text-mist">
                {lg.mine.rank === 1
                  ? `${lg.mine.name} is #1. hold the line.`
                  : `${lg.mine.name} is #${lg.mine.rank}. ${lg.top3[0]?.name} is ${lg.mine.gap.toLocaleString("en-IN")} aura ahead. it's on.`}
              </span>
              <div className="mt-2.5 flex h-[140px] items-end gap-2">
                {podium.map((c) => {
                  const you = c.name === lg.mine.name;
                  return (
                    <div key={c.name} className={`flex flex-1 flex-col items-center rounded-t-[14px] border-[3px] border-b-0 border-ink pt-2 text-ink ${you ? "bg-lime" : "bg-white"}`} style={{ height: heights[c.rank] ?? 76 }}>
                      <span className="font-display text-[26px] leading-none font-extrabold">{c.rank}</span>
                      <span className="text-[11px] font-extrabold">{c.name.toUpperCase()}</span>
                      {you && <span className="mt-1 rounded-full bg-ink px-1.5 py-px text-[10px] font-extrabold text-lime">YOU</span>}
                    </div>
                  );
                })}
              </div>
            </Link>

            <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5 rounded-[32px] border-[3px] border-zinc-700 bg-zinc-900 p-[22px]">
              <span className="text-xs font-extrabold tracking-[0.14em] text-lime">ALL-J&amp;K LIVE MOCK</span>
              <span className="font-display text-[38px] leading-none font-extrabold tracking-[-0.05em]">{d.live?.state === "open" ? "live now" : "this sunday"}</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[[pad(dd), dd === 1 ? "DAY" : "DAYS"], [pad(hh), "HRS"], [pad(mm), "MIN"]].map(([v, l]) => (
                  <span key={l} className="rounded-[14px] bg-ink p-2 text-center font-display text-[26px] font-extrabold text-lime">
                    {v}<span className="block font-sans text-[10px] text-zinc-400">{l}</span>
                  </span>
                ))}
              </div>
              {d.live?.state === "open" ? (
                <Link href={`/exam?id=${d.live.id}`} className="mt-auto flex min-h-[50px] items-center justify-center rounded-full bg-lime font-display text-lg font-extrabold text-ink">enter the hall</Link>
              ) : (
                <button type="button" aria-pressed={seat} disabled={busy || !d.live} onClick={reserve} className="mt-auto flex min-h-[50px] cursor-pointer items-center justify-center rounded-full bg-lime font-display text-lg font-extrabold text-ink disabled:cursor-wait">{seat ? "seat reserved ✓" : "reserve my seat"}</button>
              )}
              {d.live && <span className="text-center text-xs font-bold text-zinc-400">{d.live.seats.toLocaleString("en-IN")} {d.live.seats === 1 ? "seat" : "seats"} reserved</span>}
            </div>

            <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5 rounded-[32px] border-[3px] border-white bg-white p-[22px] text-ink">
              <span className="font-serif text-[32px] leading-none italic">your Ls this week</span>
              {d.ls.length === 0 && <span className="text-sm font-bold text-zinc-600">no Ls this week. suspicious. go take a drop.</span>}
              {d.ls.map((l) => (
                <Link key={l.topic} href={mistakesHref(l.topic)} className="flex items-center gap-2.5 rounded-2xl border-2 border-ink px-3 py-2.5 hover:bg-cream">
                  <span className="flex-1 text-sm font-bold">{l.topic}</span>
                  <span className="rounded-full border-2 border-ink bg-pink px-[9px] py-px font-display text-sm font-extrabold">{l.n}</span>
                </Link>
              ))}
              <Link href="/quiz?mode=mistakes" className="mt-auto flex min-h-[50px] items-center justify-center rounded-full bg-ink font-display text-lg font-extrabold text-white">turn Ls into Ws</Link>
              <Link href="/weak-spot" className="flex min-h-11 items-center justify-center rounded-full border-[2.5px] border-ink bg-orange text-sm font-extrabold">or cook a weak spot mock →</Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
