"use client";

import Link from "next/link";
import Gate from "@/components/Gate";
import { errorText, useApi } from "@/lib/api";
import { setQuery, WithQuery } from "@/lib/query";
import type { CAMonth } from "@/lib/types";
import { usePlan } from "@/lib/user";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const monthName = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
function dayName(day: string) {
  const d = new Date(`${day}T00:00:00Z`);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} · ${WEEKDAYS[d.getUTCDay()]}`;
}
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const BUTTON = "flex min-h-11 cursor-pointer items-center rounded-full border-[2.5px] border-ink px-[18px] text-[15px] font-extrabold";

export default function MonthView() {
  return (
    <Gate fallback={<div className="min-h-screen bg-cream" aria-busy="true" />}>
      {() => <WithQuery>{(query) => <Month asked={query.get("m")} />}</WithQuery>}
    </Gate>
  );
}

function Blocked({ text, upsell }: { text: string; upsell: boolean }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-cream px-6 text-center text-ink">
      <p className="max-w-[520px] font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em]">{text}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {upsell && <Link href="/pricing" className={`${BUTTON} bg-lime`}>see Pro</Link>}
        <Link href="/current-affairs" className={`${BUTTON} bg-white`}>back to current affairs</Link>
      </div>
    </div>
  );
}

function Month({ asked }: { asked: string | null }) {
  const valid = asked && /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : null;
  const [plan] = usePlan();
  const pro = plan.tier === "pro";
  // The plan is already known here, so free students see the upsell without a request the server would refuse.
  const { data, error } = useApi<CAMonth>(pro ? `/api/current-affairs/month${valid ? `?m=${valid}` : ""}` : null);

  if (!pro) return <Blocked text="The monthly current affairs PDF comes with Pro." upsell />;
  if (error) return <Blocked text={errorText(error)} upsell={error.status === 402} />;
  if (!data) return <div className="min-h-screen bg-cream" aria-busy="true" />;

  const title = monthName(data.month);
  const stories = data.days.reduce((a, d) => a + d.stories.length, 0);
  const lines = data.days.reduce((a, d) => a + d.oneLiners.length, 0);

  return (
    <div className="min-h-screen bg-cream text-ink print:bg-white">
      <div className="page-wrap flex flex-wrap items-center justify-between gap-3 py-5 print:hidden">
        <Link href="/current-affairs" className={`${BUTTON} bg-white`}>← current affairs</Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-2 text-[15px] font-extrabold">
            month
            <select
              value={data.month}
              onChange={(e) => setQuery("m", e.target.value)}
              className="min-h-11 rounded-full border-[2.5px] border-ink bg-white px-3 text-[15px] font-bold"
            >
              {data.months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
          </label>
          <button type="button" onClick={() => window.print()} className={`${BUTTON} bg-ink text-lime`}>save as PDF</button>
        </div>
      </div>
      <p className="page-wrap pb-4 text-sm font-semibold text-zinc-600 print:hidden">
        &ldquo;Save as PDF&rdquo; opens your browser&apos;s print window. Pick &ldquo;Save as PDF&rdquo; as the printer.
      </p>

      <article className="page-wrap pb-16 print:max-w-none print:px-0 print:pb-0">
        <header className="flex flex-col gap-1 border-b-[3px] border-ink pb-5">
          <span className="text-xs font-extrabold tracking-[0.14em]">CURRYAF · CURRENT AFFAIRS</span>
          <h1 className="font-display text-[clamp(48px,7vw,84px)] leading-[0.95] font-extrabold tracking-[-0.05em]">{title}</h1>
          <p className="text-[15px] font-semibold text-zinc-700">{plural(stories, "story")} · {plural(lines, "one-liner")} · {plural(data.days.length, "day")}</p>
        </header>

        {data.days.length === 0 && <p className="py-8 font-serif text-[28px] italic">Nothing was posted in {title}.</p>}

        {data.days.map((d) => (
          <section key={d.day} className="border-b border-zinc-300 py-6">
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.02em] break-after-avoid">{dayName(d.day)}</h2>
            {d.stories.map((s) => (
              <div key={s.id} className="mt-4 flex flex-col gap-1 break-inside-avoid">
                <span className="text-xs font-extrabold tracking-[0.1em] text-zinc-600">{s.cat.toUpperCase()}</span>
                <h3 className="text-lg leading-snug font-extrabold">{s.headline}</h3>
                <p className="text-[15px] leading-normal whitespace-pre-line">{s.summary}</p>
                <p className="text-sm leading-normal"><span className="font-serif italic">exam angle:</span> {s.angle}</p>
              </div>
            ))}
            {d.oneLiners.length > 0 && (
              <div className="mt-4 break-inside-avoid">
                <h3 className="text-xs font-extrabold tracking-[0.1em] text-zinc-600">ONE-LINERS</h3>
                <ul className="mt-1 list-disc pl-5 text-[15px] leading-normal">
                  {d.oneLiners.map((o, i) => <li key={i}>{o}</li>)}
                </ul>
              </div>
            )}
          </section>
        ))}
        <footer className="pt-6 text-xs text-zinc-600">From CurryAF, for your own revision.</footer>
      </article>
    </div>
  );
}
