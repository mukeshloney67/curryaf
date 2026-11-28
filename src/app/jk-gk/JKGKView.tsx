"use client";

import Link from "next/link";
import { Breadcrumb, SiteFooter, SiteNav } from "@/components/site";
import { ToastButton } from "@/components/toast";
import { ArrowCircle, Chinu, Grain, Marquee } from "@/components/ui";
import { JK_TOPICS } from "@/data/sample";
import { practiceHref, setQuery, WithQuery } from "@/lib/query";
import { showTopic } from "@/lib/scroll";

const PASSES_NOTES = "/jk-gk/geography/passes";
const NOTES_BTN = "flex h-[58px] items-center rounded-full border-2 border-white px-[22px] font-serif text-2xl italic";
const SUB_ROW = "flex items-center gap-3.5 rounded-[18px] border-[1.5px] border-zinc-700 bg-zinc-900 px-4 py-3.5 hover:border-zinc-400";

export default function JKGKView() {
  return <WithQuery>{(query) => <JKGK topic={query.get("topic")} />}</WithQuery>;
}

function JKGK({ topic }: { topic: string | null }) {
  const sel = JK_TOPICS.find((t) => t.id === topic) ?? JK_TOPICS.find((t) => t.id === "geo")!;
  const noNotes = (name: string) => `notes for “${name}” aren't written yet.`;
  const practise = (name: string) => ({ label: "practise it instead", href: practiceHref(name) });

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav active="J&K GK" />

      <header className="relative overflow-hidden border-b-[3px] border-ink bg-pink">
        <Grain id="grain-jk" opacity={0.18} />
        <div className="page-wrap relative flex flex-wrap items-center justify-between gap-12 pt-10 pb-[70px]">
          <div className="flex min-w-0 flex-[1_1_560px] flex-col">
            <div className="mb-3.5"><Breadcrumb items={[{ label: "Home", href: "/" }, { label: "J&K GK" }]} /></div>
            <h1 className="flex flex-col">
              <span className="-ml-[0.03em] font-display text-[clamp(150px,19vw,290px)] leading-[0.78] font-extrabold tracking-[-0.08em]">J&amp;K</span>
              <span className="mt-2 font-serif text-[clamp(52px,6.4vw,96px)] leading-[0.95] font-normal italic">general knowledge.</span>
            </h1>
            <p className="mt-[22px] max-w-[540px] text-[19px] leading-normal font-medium">From the Rajatarangini to the 2019 Reorganisation Act, from the Jhelum to Rouf. Nine topics, each with short notes and practice sets.</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <span className="rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-lime">9 topics</span>
              <span className="rounded-full border-[2.5px] border-ink bg-white px-4 py-1.5 text-sm font-extrabold">notes + practice</span>
              <span className="rounded-full border-[2.5px] border-ink bg-white px-4 py-1.5 text-sm font-extrabold">PYQs tagged by topic</span>
            </div>
          </div>

          <div className="relative flex min-w-0 flex-[0_1_400px] flex-col gap-[22px] pt-[30px]">
            <Chinu width={96} className="anim-wiggle absolute -top-[30px] -right-2.5 z-[2]" />
            <div className="flex -rotate-2 items-center gap-[18px] rounded-[30px] bg-ink p-[22px] text-white shadow-[6px_6px_0_#D4FF3F]">
              <div className="relative size-24 shrink-0">
                <svg width="96" height="96" viewBox="0 0 100 100" role="img" aria-label="61 percent of J&K GK covered">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#27272A" strokeWidth={12} />
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#D4FF3F" strokeWidth={12} strokeLinecap="round" strokeDasharray="153 251" transform="rotate(-90 50 50)" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center font-display text-[26px] font-extrabold tracking-[-0.04em]">61%</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-serif text-[28px] leading-none italic">your progress</span>
                <span className="text-sm text-zinc-300">Weakest: Personalities. Strongest: Geography.</span>
              </div>
            </div>
            <div className="flex rotate-[1.5deg] flex-col gap-2 rounded-[30px] border-[3px] border-ink bg-white px-[22px] py-5 shadow-hard">
              <span className="text-xs font-extrabold tracking-[0.14em]">FACT OF THE DAY</span>
              <p className="font-display text-[21px] leading-[1.2] font-bold tracking-[-0.02em]">Wular Lake in Bandipora is one of Asia's largest freshwater lakes. The Jhelum flows through it.</p>
            </div>
          </div>
        </div>
      </header>

      <div className="overflow-hidden border-b-[3px] border-ink bg-ink py-3.5 text-white" aria-hidden="true">
        <Marquee className="font-serif text-[30px] italic [animation-duration:24s]" text="Rajatarangini · Zoji La · Wular · Lal Ded · Treaty of Amritsar · Saffron of Pampore · Hangul · Martand · Rouf · Kud · Dumhal · Chenab · Shalimar Bagh ·" />
      </div>

      <section className="page-wrap pt-[70px] pb-10">
        <div className="mb-[30px] flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-[clamp(44px,6vw,84px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
            pick a <span className="font-serif font-normal tracking-[-0.01em] italic">topic</span>
          </h2>
          <span className="text-[15px] font-semibold">Tap a tile to see what's inside.</span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-[18px]">
          {JK_TOPICS.map((t, i) => {
            const on = sel.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => { setQuery("topic", t.id); showTopic(); }}
                aria-pressed={on}
                className={`flex min-h-[230px] cursor-pointer flex-col items-start gap-2.5 rounded-[30px] border-[3px] border-ink p-5 text-ink transition-transform duration-200 ${on ? "-translate-y-1 -rotate-2 shadow-[8px_8px_0_#0B0B0F]" : "shadow-[4px_4px_0_#0B0B0F]"}`}
                style={{ background: t.color }}
              >
                <span className="flex w-full items-start justify-between">
                  <span className="outline-num font-display text-[46px] leading-[0.85] font-extrabold tracking-[-0.06em]">{String(i + 1).padStart(2, "0")}</span>
                  <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-extrabold text-white">{t.pct}%</span>
                </span>
                <span className="mt-auto text-left font-display text-[26px] leading-[1.02] font-extrabold tracking-[-0.03em]">{t.name}</span>
                <span className="text-left text-sm font-semibold">{t.short}</span>
                <span className="block h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-white">
                  <span className="block h-full bg-ink" style={{ width: `${t.pct}%` }} />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section id="topic-detail" className="page-wrap scroll-mt-4 pt-5 pb-[70px]">
        <div className="relative flex flex-wrap gap-10 rounded-[40px] bg-ink p-[clamp(24px,4vw,48px)] text-white">
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-3.5">
            <span className="text-xs font-extrabold tracking-[0.16em] text-lime">INSIDE THIS TOPIC</span>
            <h2 className="font-display text-[clamp(44px,5.5vw,76px)] leading-[0.95] font-extrabold tracking-[-0.05em]">{sel.name}</h2>
            <p className="font-serif text-[28px] leading-[1.15] text-zinc-300 italic">{sel.short}</p>
            <div className="mt-3.5 flex flex-wrap gap-3">
              <Link href={practiceHref(sel.name)} className="flex h-[58px] items-center gap-3 rounded-full bg-lime pr-2 pl-[22px] font-display text-[19px] font-extrabold text-ink">
                practice 20 Qs <ArrowCircle size={42} />
              </Link>
              {sel.id === "geo" ? (
                <Link href={PASSES_NOTES} className={NOTES_BTN}>read the notes</Link>
              ) : (
                <ToastButton message={noNotes(sel.name)} action={practise(sel.name)} className={NOTES_BTN}>read the notes</ToastButton>
              )}
            </div>
          </div>
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-2.5">
            {sel.subs.map((s) => {
              const inner = (written: boolean) => (
                <>
                  <span className="size-3 shrink-0 rounded-full" style={{ background: sel.color }} />
                  <span className="flex-1 text-[17px] font-bold">{s}</span>
                  <span className={`text-xs font-extrabold tracking-[0.08em] ${written ? "text-lime" : "text-zinc-500"}`}>{written ? "NOTES" : "SOON"}</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A1A1AA" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                </>
              );
              return s.startsWith("Passes") ? (
                <Link key={s} href={PASSES_NOTES} className={SUB_ROW}>{inner(true)}</Link>
              ) : (
                <ToastButton key={s} message={noNotes(s)} action={practise(s)} className={SUB_ROW}>{inner(false)}</ToastButton>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-y-[3px] border-ink bg-lime">
        <div className="page-wrap py-20">
          <h2 className="mb-9 font-serif text-[clamp(48px,6.5vw,96px)] leading-[0.95] font-normal italic">three ways to practise</h2>
          <div className="flex flex-wrap gap-5">
            <Link href="/quiz?mode=practice" className="flex min-h-[230px] min-w-0 flex-[1_1_280px] flex-col gap-2.5 rounded-[30px] border-[3px] border-ink bg-white p-[26px] shadow-hard">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5M9 8h6M9 12h4" /></svg>
              <h3 className="mt-auto font-display text-[34px] font-extrabold tracking-[-0.04em]">practice</h3>
              <p className="text-[15px] leading-normal font-medium">No timer. Read the "why" after every question.</p>
            </Link>
            <Link href="/quiz?mode=speed" className="flex min-h-[230px] min-w-0 flex-[1_1_280px] -rotate-[1.5deg] flex-col gap-2.5 rounded-[30px] border-[3px] border-ink bg-ink p-[26px] text-white shadow-[5px_5px_0_#FF8AD1]">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>
              <h3 className="mt-auto font-display text-[34px] font-extrabold tracking-[-0.04em]">speed round</h3>
              <p className="text-[15px] leading-normal text-zinc-300">60 seconds. As many as you can. Beat your best.</p>
            </Link>
            <Link href="/quiz?mode=mistakes" className="flex min-h-[230px] min-w-0 flex-[1_1_280px] rotate-1 flex-col gap-2.5 rounded-[30px] border-[3px] border-ink bg-lilac p-[26px] shadow-hard">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5" /></svg>
              <h3 className="mt-auto font-display text-[34px] font-extrabold tracking-[-0.04em]">fix my mistakes</h3>
              <p className="text-[15px] leading-normal font-medium">Only the questions you got wrong, until you get them right.</p>
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
