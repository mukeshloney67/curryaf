"use client";

import Link from "next/link";
import { SiteFooter, SiteNav } from "@/components/site";
import { Chinu, Grain } from "@/components/ui";
import { useApi } from "@/lib/api";
import { setQuery, WithQuery } from "@/lib/query";
import type { DistrictRow, League, StudentRow } from "@/lib/types";

type View = "districts" | "mine";
type Div = "all" | "jammu" | "kashmir";
type Row = { rank: number; name: string; sub: string; value: number; move: number; me: boolean };

function Toggle<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5 rounded-[26px] border-[2.5px] border-ink bg-white p-[5px]">
      {options.map(([id, text]) => {
        const on = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onPick(id)}
            aria-pressed={on}
            className={`min-h-10 cursor-pointer rounded-full px-4 text-sm font-extrabold ${on ? "bg-ink text-lime" : "bg-transparent text-ink"}`}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}

const scoring = (weeks: number) => [
  { n: "01", color: "#D4FF3F", title: "You earn aura", body: "Right answers, daily quests, mocks and reports that fix a question all earn aura for you and for your district." },
  { n: "02", color: "#FF8AD1", title: "Fair for small districts", body: "Districts are ranked by average aura per active student, so Kishtwar can beat Jammu on effort, not size." },
  { n: "03", color: "#FF6A2B", title: "Seasons reset", body: `Each season runs ${weeks} weeks. Everyone starts from zero again, so a late starter always has a shot.` },
];

const PODIUM = [
  { place: 2, h: "h-[190px]", bg: "bg-white", size: "text-[52px]" },
  { place: 1, h: "h-[240px]", bg: "bg-lime", size: "text-[64px]" },
  { place: 3, h: "h-[150px]", bg: "bg-pink", size: "text-5xl" },
];

export default function LeagueView() {
  return (
    <WithQuery>
      {(query) => <LeaguePage start={query.get("view") === "students" ? "mine" : "districts"} div={(["jammu", "kashmir"] as const).find((d) => d === query.get("div")) ?? "all"} />}
    </WithQuery>
  );
}

function LeaguePage({ start, div }: { start: View; div: Div }) {
  const view = start;
  const isDistricts = view === "districts";
  // The podium always shows districts, so that list is always loaded.
  const districts = useApi<League>("/api/league?view=districts");
  const students = useApi<League>(isDistricts ? null : "/api/league?view=students");
  const d = districts.data;
  const shown = isDistricts ? d : students.data;
  const myDistrict = d?.district ?? null;
  const season = d?.season;

  const list: Row[] = !shown
    ? []
    : isDistricts
      ? (shown.rows as DistrictRow[])
          .filter((r) => div === "all" || r.division === div)
          .map((r) => ({
            rank: r.rank, name: r.name, value: r.aura, move: r.move, me: r.name === myDistrict,
            sub: `${r.division === "jammu" ? "Jammu" : "Kashmir"} division · ${r.active} active`,
          }))
      : (shown.rows as StudentRow[]).map((r) => ({ rank: r.rank, name: r.me ? `${r.name} (you)` : r.name, sub: r.sub, value: r.aura, move: r.move, me: r.me }));

  const max = Math.max(1, ...list.map((r) => r.value));
  const top3 = (d?.rows as DistrictRow[] | undefined)?.slice(0, 3) ?? [];
  const live = top3.some((r) => r.aura > 0);
  const setView = (v: View) => setQuery("view", v === "mine" ? "students" : null);
  const setDiv = (v: Div) => setQuery("div", v === "all" ? null : v);

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav active="District League" />

      <header className="relative overflow-hidden border-b-[3px] border-ink bg-electric text-white">
        <Grain id="grain-league" opacity={0.22} />
        <div className="page-wrap relative flex flex-wrap items-end justify-between gap-10 pt-10">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col pb-[50px]">
            <span className="mb-[18px] flex items-center gap-2 self-start rounded-full bg-ink px-3 py-[7px] text-xs font-extrabold tracking-[0.14em]">
              <span className="anim-pulse block size-2 rounded-full bg-lime" />
              {season ? `SEASON ${season.n} · ${season.daysLeft <= 1 ? "ENDS TODAY" : `ENDS IN ${season.daysLeft} DAYS`}` : "THIS SEASON"}
            </span>
            <span className="font-serif text-[clamp(48px,5.6vw,84px)] leading-[0.9] italic">the</span>
            <h1 className="font-display text-[clamp(80px,14vw,220px)] leading-[0.78] font-extrabold tracking-[-0.08em] text-lime">district league.</h1>
            <p className="mt-[22px] max-w-[540px] text-[19px] leading-normal font-semibold">
              All 20 districts of J&amp;K. Every quiz you take adds to your district&apos;s score. One season, one champion district.
            </p>
          </div>

          <div
            role="img"
            aria-label={live ? `Season podium: ${top3.map((r) => `${r.rank} ${r.name}`).join(", ")}` : "The season podium fills as students earn aura"}
            className="relative flex h-[340px] min-w-0 flex-[0_1_460px] items-end gap-2.5 text-ink"
          >
            <Chinu width={90} mood="big" decorative className="anim-wiggle absolute -top-1.5 left-[calc(50%-45px)]" />
            {PODIUM.map((p) => (
              <div key={p.place} className={`flex flex-1 flex-col items-center rounded-t-[22px] border-[3px] border-b-0 border-ink pt-3.5 ${p.h} ${p.bg}`}>
                <span className={`font-display leading-none font-extrabold ${p.size}`}>{p.place}</span>
                <span className="text-[15px] font-extrabold">{live ? top3[p.place - 1]?.name : "?"}</span>
              </div>
            ))}
          </div>
        </div>
      </header>

      <section className="page-wrap pt-14 pb-10">
        <div className="mb-[22px] flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-[clamp(44px,5.5vw,80px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
            the <span className="font-serif font-normal tracking-[-0.01em] italic">standings</span>
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <Toggle label="View" value={view} onPick={setView} options={[["districts", "all districts"], ["mine", myDistrict ? `inside ${myDistrict}` : "inside my district"]]} />
            {isDistricts && (
              <Toggle label="Division" value={div} onPick={setDiv} options={[["all", "both divisions"], ["jammu", "Jammu div."], ["kashmir", "Kashmir div."]]} />
            )}
          </div>
        </div>

        {!isDistricts && students.data && !students.data.district ? (
          <div className="flex flex-col items-start gap-3 rounded-[32px] border-[3px] border-ink bg-white p-6 shadow-hard">
            <p className="font-display text-2xl font-extrabold tracking-[-0.02em]">{students.data.signedIn ? "Finish signing up to see your district." : "Sign in to see the students in your district."}</p>
            <Link href={students.data.signedIn ? "/signup?next=/league?view=students" : "/signup?mode=login&next=/league?view=students"} className="flex min-h-12 items-center rounded-full bg-ink px-6 font-display text-lg font-extrabold text-lime">
              {students.data.signedIn ? "finish signing up" : "sign in"}
            </Link>
          </div>
        ) : (
        <div className="overflow-x-auto rounded-[32px] border-[3px] border-ink bg-white p-3 shadow-hard">
          <ol className="flex min-w-[560px] flex-col gap-1.5" aria-label={isDistricts ? "District standings" : `Students in ${myDistrict}`} aria-busy={!shown}>
            <li aria-hidden="true" className="flex items-center gap-3.5 px-3.5 py-2 text-xs font-extrabold tracking-[0.1em] text-zinc-600">
              <span className="w-11">RANK</span>
              <span className="w-[190px]">{isDistricts ? "DISTRICT" : "STUDENT"}</span>
              <span className="flex-1">{isDistricts ? "AVG AURA PER ACTIVE STUDENT" : "AURA THIS SEASON"}</span>
              <span className="w-20 text-right">MOVE</span>
            </li>
            {list.map((d) => (
              <li
                key={`${d.rank}-${d.name}`}
                className={`flex items-center gap-3.5 rounded-[18px] px-3.5 py-2.5 ${d.me ? "border-[2.5px] border-ink bg-lime" : d.rank <= 3 ? "bg-cream" : ""}`}
              >
                <span className="w-11 font-display text-2xl font-extrabold">#{d.rank}</span>
                <span className="flex w-[190px] flex-col">
                  <span className="text-base font-extrabold">{d.name}</span>
                  <span className="text-xs font-semibold text-zinc-600">{d.sub}</span>
                </span>
                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className="block h-4 flex-1 overflow-hidden rounded-r-md bg-cream">
                    <span className={`block h-full rounded-r-md ${d.me ? "bg-ink" : "bg-electric"}`} style={{ width: `${((d.value / max) * 100).toFixed(1)}%` }} />
                  </span>
                  <span className="w-[62px] text-right font-display text-[17px] font-extrabold">{d.value.toLocaleString("en-IN")}</span>
                </span>
                <span className={`relative w-20 text-right text-sm font-extrabold ${d.move > 0 ? "text-green-700" : d.move < 0 ? "text-red-700" : "text-zinc-600"}`}>
                  {d.move > 0 ? `▲ ${d.move}` : d.move < 0 ? `▼ ${Math.abs(d.move)}` : "–"}
                  <span className="sr-only">{d.move > 0 ? " places up" : d.move < 0 ? " places down" : " no change"}</span>
                </span>
              </li>
            ))}
            {shown && list.length === 0 && <li className="px-3.5 py-4 text-[15px] font-bold text-zinc-600">Nobody has earned aura here this season yet. First one in sets the pace.</li>}
          </ol>
        </div>
        )}
        <p className="mt-3.5 text-[13px] text-zinc-600">
          {isDistricts ? "Moves count places gained or lost since Monday." : `Students who earned aura this season${shown?.total ? ` · ${shown.total} in all` : ""}. Moves are since Monday.`}
        </p>
      </section>

      <section className="bg-ink text-white">
        <div className="page-wrap py-[90px]">
          <h2 className="mb-10 font-display text-[clamp(48px,6vw,88px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
            how it&apos;s <span className="font-serif font-normal tracking-[-0.01em] text-lime italic">scored.</span>
          </h2>
          <div className="flex flex-wrap gap-5">
            {scoring(season?.weeks ?? 8).map((s) => (
              <div key={s.n} className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5 border-t-[3px] pt-5" style={{ borderColor: s.color }}>
                <span className="font-display text-8xl leading-[0.8] font-extrabold tracking-[-0.06em] text-transparent" style={{ WebkitTextStroke: `2px ${s.color}` }}>{s.n}</span>
                <h3 className="font-display text-[28px] font-extrabold tracking-[-0.03em]">{s.title}</h3>
                <p className="text-base leading-[1.55] text-zinc-300">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-wrap py-[90px]">
        <h2 className="mb-[34px] font-display text-[clamp(44px,5.5vw,80px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
          what the <span className="font-serif font-normal tracking-[-0.01em] italic">winners get</span>
        </h2>
        <div className="flex flex-wrap gap-5">
          <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5 rounded-[32px] border-[3px] border-ink bg-lime p-[26px] shadow-hard">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8" /></svg>
            <h3 className="font-display text-[30px] font-extrabold tracking-[-0.03em]">Champion banner</h3>
            <p className="text-[15px] leading-normal font-semibold">The winning district&apos;s name goes on the CurryAF home page for the whole next season.</p>
          </div>
          <div className="flex min-w-0 flex-[1_1_280px] -rotate-1 flex-col gap-2.5 rounded-[32px] border-[3px] border-ink bg-pink p-[26px] shadow-hard">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6" /><path d="M8.5 14L7 22l5-3 5 3-1.5-8" /></svg>
            <h3 className="font-display text-[30px] font-extrabold tracking-[-0.03em]">Season badge</h3>
            <p className="text-[15px] leading-normal font-semibold">Every active student in the top 3 districts gets a permanent season badge on their profile.</p>
          </div>
          <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5 rounded-[32px] border-[3px] border-ink bg-white p-[26px] shadow-hard">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2l3 6 6.5 1-4.7 4.6 1.1 6.4L12 17l-5.9 3 1.1-6.4L2.5 9 9 8z" /></svg>
            <h3 className="font-display text-[30px] font-extrabold tracking-[-0.03em]">Hall of fame</h3>
            <p className="text-[15px] leading-normal font-semibold">The top student from each district is listed in the season hall of fame. Bragging rights, forever.</p>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
