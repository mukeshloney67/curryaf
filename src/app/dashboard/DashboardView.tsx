"use client";

import Link from "next/link";
import ProfileAvatar from "@/components/ProfileAvatar";
import { toast } from "@/components/toast";
import { ArrowCircle, Chinu, Flame, Logo, Sparkle } from "@/components/ui";
import { useStored } from "@/lib/store";
import { planName, usePlan, useProfile } from "@/lib/user";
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

const QUESTS = [
  { id: "drop", label: "do the daily drop", reward: "+150" },
  { id: "fix", label: "fix 5 of your Ls", reward: "+50" },
  { id: "topic", label: "10 Qs of J&K polity", reward: "+80" },
];

const mistakesHref = (topic: string) => `/quiz?mode=mistakes&topic=${encodeURIComponent(topic)}`;

const LS = [
  { topic: "J&K polity: key dates", n: 3 },
  { topic: "Districts & lakes", n: 2 },
  { topic: "Current affairs: sports", n: 2 },
];

export default function DashboardView() {
  const [done, setDone] = useStored<Record<string, boolean>>("quests", { drop: false, fix: true, topic: false });
  const n = Object.values(done).filter(Boolean).length;
  const [profile] = useProfile();
  const [plan] = usePlan();
  const [seat, setSeat] = useStored("sunday-seat", false);

  function reserve() {
    setSeat(!seat);
    toast(seat ? "seat released. you can reserve again any time before Sunday." : "seat saved on this device. see you Sunday.");
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-ink text-white">
      <header className="border-b-[1.5px] border-zinc-800">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-4 px-[clamp(16px,3vw,36px)] py-4">
          <Logo size={24} />
          <TopicSearch />
          <div className="ml-auto flex items-center gap-2.5">
            <Link href="/stats" className="flex min-h-11 items-center gap-1.5 rounded-full bg-lilac px-3.5 py-2 font-display text-base font-extrabold text-ink"><Sparkle size={16} />1,240 aura</Link>
            <Link href="/stats" className="flex min-h-11 -rotate-3 items-center gap-1 rounded-full bg-orange px-3.5 py-2 font-display text-base font-extrabold text-ink" aria-label="8 day streak. See your stats."><Flame />8</Link>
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
                <Link href="/pricing" className="mt-1 flex min-h-11 items-center self-start rounded-full bg-ink px-4 text-[13px] font-extrabold text-white">[YOUR PRICE] / month</Link>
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
              <span className="font-display text-[clamp(56px,6vw,92px)] leading-[0.88] font-extrabold tracking-[-0.06em]">yo {profile.name.trim().split(" ")[0].toLowerCase() || "zoya"},</span>
              <span className="font-serif text-[clamp(40px,4.4vw,66px)] leading-none font-normal text-lime italic">it's giving topper era.</span>
            </h1>
            <div className="flex flex-wrap gap-2">
              <span className="rotate-[4deg] rounded-[14px] bg-white px-3 py-1.5 text-sm font-extrabold text-ink">day 8 of study era</span>
              <span className="-rotate-3 rounded-[14px] border-2 border-white bg-electric px-3 py-1.5 text-sm font-extrabold">FRI · 27 NOV</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            <div className="relative flex min-h-[320px] min-w-0 flex-[2_1_440px] flex-col gap-3 overflow-hidden rounded-[34px] border-[3px] border-white bg-lime p-[26px] text-ink">
              <span className="flex items-center gap-2 self-start rounded-full bg-ink px-3 py-[7px] text-xs font-extrabold tracking-[0.14em] text-white">
                <span className="anim-pulse block size-2 rounded-full bg-pink" />TODAY'S DROP IS LIVE
              </span>
              <h2 className="mt-auto flex flex-wrap items-baseline gap-x-3">
                <span className="font-display text-[clamp(72px,8vw,116px)] leading-[0.82] font-extrabold tracking-[-0.07em]">DAILY</span>
                <span className="font-serif text-[clamp(56px,6vw,88px)] leading-[0.82] font-normal italic">drop</span>
              </h2>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-base font-bold">15 Qs · 10 min · <span className="rounded-full bg-ink px-2.5 py-[3px] text-lime">+150 aura</span></span>
                <Link href="/quiz" className="flex h-[62px] items-center gap-3 rounded-full bg-ink pr-2 pl-6 font-display text-[22px] font-extrabold text-white">
                  lock in <ArrowCircle size={46} bg="#D4FF3F" color="#0B0B0F" />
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
              {QUESTS.map((q) => {
                const d = !!done[q.id];
                return (
                  <button key={q.id} type="button" onClick={() => setDone((s) => ({ ...s, [q.id]: !d }))} aria-pressed={d} className={`flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[18px] border-[2.5px] border-ink py-2 pr-3.5 pl-2.5 text-left text-ink ${d ? "bg-lime" : "bg-white shadow-hard-sm"}`}>
                    <span className={`flex size-7 shrink-0 items-center justify-center rounded-[9px] border-[2.5px] border-ink ${d ? "bg-white" : ""}`}>
                      {d && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0B0B0F" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
                    </span>
                    <span className={`flex-1 text-[15px] font-bold ${d ? "line-through" : ""}`}>{q.label}</span>
                    <span className="font-display text-[15px] font-extrabold whitespace-nowrap">{q.reward}</span>
                  </button>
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
                <span className="font-display text-[84px] leading-[0.85] font-extrabold tracking-[-0.07em]">8</span>
                <span className="text-lg font-extrabold">day streak</span>
              </span>
              <div className="grid grid-cols-7 gap-[5px]" role="img" aria-label="Practised Monday to Friday this week">
                {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => (
                  <span key={i} className={`flex h-[30px] items-center justify-center rounded-[9px] text-xs font-extrabold ${i < 5 ? "bg-ink text-orange" : "border-2 border-dashed border-ink"}`}>{l}</span>
                ))}
              </div>
              <span className="text-[13px] font-bold">don't break the chain, bestie.</span>
            </Link>

            <Link href="/stats" className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5 rounded-[32px] border-[3px] border-white bg-lilac p-[22px] text-ink">
              <span className="font-serif text-[28px] leading-none italic">aura level</span>
              <span className="font-display text-[84px] leading-[0.85] font-extrabold tracking-[-0.07em]">07</span>
              <div className="h-3.5 overflow-hidden rounded-full border-[2.5px] border-ink bg-white"><div className="h-full w-[83%] bg-ink" /></div>
              <span className="text-[13px] font-bold">260 aura to level 8</span>
              <div className="flex flex-wrap gap-1.5">
                <span className="-rotate-3 rounded-full border-2 border-ink bg-lime px-2.5 py-[3px] text-xs font-extrabold">early bird</span>
                <span className="rotate-2 rounded-full border-2 border-ink bg-orange px-2.5 py-[3px] text-xs font-extrabold">7-day streak</span>
                <span className="rounded-full border-2 border-ink bg-pink px-2.5 py-[3px] text-xs font-extrabold">J&amp;K nerd</span>
                <span className="rounded-full border-2 border-dashed border-ink px-2.5 py-[3px] text-xs font-extrabold">speedrunner · locked</span>
              </div>
            </Link>

            <div className="flex min-w-0 flex-[1_1_260px] rotate-1 flex-col gap-1.5 rounded-[32px] border-[3px] border-white bg-pink p-[22px] text-ink">
              <span className="font-serif text-[28px] leading-none italic">Patwari exam in</span>
              <span className="font-display text-[84px] leading-[0.9] font-extrabold tracking-[-0.07em]">[N]</span>
              <span className="text-lg font-extrabold">days</span>
              <span className="mt-auto text-[13px] font-bold">not cooked yet. keep stacking Ws.</span>
              <span className="text-[11px] font-semibold">Date from the official JKSSB notification.</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            <Link href="/league" className="flex min-w-0 flex-[1_1_340px] flex-col gap-2 overflow-hidden rounded-[32px] border-[3px] border-white bg-electric px-[22px] pt-[22px]">
              <span className="font-serif text-[32px] leading-none italic">district league</span>
              <span className="text-sm font-semibold text-mist">Srinagar is #2. Jammu is [XP] ahead. it's on.</span>
              <div className="mt-2.5 flex h-[140px] items-end gap-2">
                {[
                  { rank: 2, name: "SRINAGAR", h: 104, bg: "bg-lime", you: true },
                  { rank: 1, name: "JAMMU", h: 136, bg: "bg-white" },
                  { rank: 3, name: "ANANTNAG", h: 76, bg: "bg-white" },
                ].map((c) => (
                  <div key={c.name} className={`flex flex-1 flex-col items-center rounded-t-[14px] border-[3px] border-b-0 border-ink pt-2 text-ink ${c.bg}`} style={{ height: c.h }}>
                    <span className="font-display text-[26px] leading-none font-extrabold">{c.rank}</span>
                    <span className="text-[11px] font-extrabold">{c.name}</span>
                    {c.you && <span className="mt-1 rounded-full bg-ink px-1.5 py-px text-[10px] font-extrabold text-lime">YOU</span>}
                  </div>
                ))}
              </div>
            </Link>

            <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5 rounded-[32px] border-[3px] border-zinc-700 bg-zinc-900 p-[22px]">
              <span className="text-xs font-extrabold tracking-[0.14em] text-lime">ALL-J&amp;K LIVE MOCK</span>
              <span className="font-display text-[38px] leading-none font-extrabold tracking-[-0.05em]">this sunday</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[["01", "DAY"], ["14", "HRS"], ["36", "MIN"]].map(([v, l]) => (
                  <span key={l} className="rounded-[14px] bg-ink p-2 text-center font-display text-[26px] font-extrabold text-lime">
                    {v}<span className="block font-sans text-[10px] text-zinc-400">{l}</span>
                  </span>
                ))}
              </div>
              <button type="button" aria-pressed={seat} onClick={reserve} className="mt-auto flex min-h-[50px] cursor-pointer items-center justify-center rounded-full bg-lime font-display text-lg font-extrabold text-ink">{seat ? "seat reserved ✓" : "reserve my seat"}</button>
            </div>

            <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5 rounded-[32px] border-[3px] border-white bg-white p-[22px] text-ink">
              <span className="font-serif text-[32px] leading-none italic">your Ls this week</span>
              {LS.map((l) => (
                <Link key={l.topic} href={mistakesHref(l.topic)} className="flex items-center gap-2.5 rounded-2xl border-2 border-ink px-3 py-2.5 hover:bg-cream">
                  <span className="flex-1 text-sm font-bold">{l.topic}</span>
                  <span className="rounded-full border-2 border-ink bg-pink px-[9px] py-px font-display text-sm font-extrabold">{l.n}</span>
                </Link>
              ))}
              <Link href="/quiz?mode=mistakes" className="mt-auto flex min-h-[50px] items-center justify-center rounded-full bg-ink font-display text-lg font-extrabold text-white">turn Ls into Ws</Link>
              <Link href="/weak-spot" className="flex min-h-11 items-center justify-center rounded-full border-[2.5px] border-ink bg-orange text-sm font-extrabold">or cook a weak spot mock →</Link>
            </div>
          </div>
          <p className="text-xs text-zinc-500">Streak, aura, league and countdown figures are sample data for the design.</p>
        </main>
      </div>
    </div>
  );
}
