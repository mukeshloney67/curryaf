"use client";

import Link from "next/link";
import { useState } from "react";
import { Breadcrumb, SiteFooter, SiteNav } from "@/components/site";
import { ToastButton } from "@/components/toast";
import { ArrowCircle, Chinu } from "@/components/ui";
import { GEO_CHAPTERS, PASSES } from "@/data/sample";
import { useStored } from "@/lib/store";

const TOC = ["The cheat table", "Zoji La", "Banihal Pass", "Exam trap", "Pir Panjal & Sinthan Top", "Quick check"];
const CHECK_OPTS = ["Zoji La", "Pir Ki Gali", "Banihal", "Khardung La"];
const CHECK_RIGHT = "Pir Ki Gali";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const notWritten = (chapter: string) => `notes for “${chapter}” aren't written yet.`;
const PRACTISE_GEO = { label: "practise geography", href: "/quiz?mode=practice&topic=Geography" };

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mt-2.5 scroll-mt-6 font-display text-[40px] leading-none font-extrabold tracking-[-0.04em]">
      {children}
    </h2>
  );
}

export default function NotesView() {
  const [pick, setPick] = useState<string | null>(null);
  const [learned, setLearned] = useStored("learned:passes", false);

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav active="J&K GK" />

      <header className="border-b-[3px] border-ink bg-lime">
        <div className="page-wrap flex flex-wrap items-end justify-between gap-[30px] pt-[34px] pb-[46px]">
          <div className="flex min-w-0 flex-[1_1_620px] flex-col gap-3">
            <Breadcrumb items={[{ label: "J&K GK", href: "/jk-gk" }, { label: "Geography", href: "/jk-gk?topic=geo#topic-detail" }, { label: "Passes" }]} />
            <h1 className="flex flex-col">
              <span className="font-display text-[clamp(90px,11vw,170px)] leading-[0.8] font-extrabold tracking-[-0.07em]">the passes.</span>
              <span className="mt-2.5 font-serif text-[clamp(32px,3.6vw,54px)] leading-[1.05] font-normal italic">five roads over the mountains, and how they&apos;ll ask about them.</span>
            </h1>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <span className="rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-extrabold text-lime">6 min read</span>
              <span className="rounded-full border-2 border-ink bg-white px-3.5 py-1 text-[13px] font-extrabold">asked in past papers</span>
              <span className="rounded-full border-2 border-ink bg-white px-3.5 py-1 text-[13px] font-extrabold">+20 aura when you finish</span>
            </div>
          </div>
          <Chinu width={100} className="anim-wiggle" />
        </div>
      </header>

      <div className="page-wrap flex flex-wrap items-start gap-10 pt-11 pb-20">
        <aside className="flex min-w-0 max-w-full flex-[1_1_240px] flex-col gap-3.5">
          <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-600">J&amp;K GEOGRAPHY</span>
          <nav aria-label="Chapters" className="flex flex-col gap-1.5">
            {GEO_CHAPTERS.map((c) => {
              const row = `flex min-h-[46px] items-center justify-between gap-2 rounded-[14px] px-3.5 text-[15px] font-bold ${
                c.status === "current" ? "bg-ink text-lime" : c.status === "done" ? "border-2 border-ink bg-white" : "border-2 border-dashed border-zinc-400 text-zinc-600"
              }`;
              return c.status === "current" ? (
                <Link key={c.label} href="/jk-gk/geography/passes" aria-current="page" className={row}>
                  {c.label}
                  <span className="text-xs font-extrabold">reading</span>
                </Link>
              ) : (
                <ToastButton key={c.label} message={notWritten(c.label)} action={PRACTISE_GEO} className={row}>
                  {c.label}
                  <span className="text-xs font-extrabold">{c.status === "done" ? "✓" : "soon"}</span>
                </ToastButton>
              );
            })}
          </nav>
          <div className="flex flex-col gap-2 rounded-[22px] border-[2.5px] border-ink bg-white p-4">
            <span className="text-xs font-extrabold tracking-[0.12em]">ON THIS PAGE</span>
            {TOC.map((t) => (
              <a key={t} href={`#${slug(t)}`} className="text-sm font-bold underline underline-offset-[3px]">{t}</a>
            ))}
          </div>
        </aside>

        <article className="flex min-w-0 max-w-[780px] flex-[999_1_620px] flex-col gap-[26px] text-lg leading-[1.7]">
          <p>
            J&amp;K sits inside the Himalaya, Pir Panjal and Zanskar ranges, so almost every road that matters goes over a pass. JKSSB loves these because each pass has one clean fact: <strong>which two places it connects</strong>. Learn that, and most questions answer themselves.
          </p>

          <div id={slug(TOC[0])} className="scroll-mt-6 overflow-x-auto rounded-[26px] border-[3px] border-ink bg-white shadow-hard">
            <table className="w-full min-w-[560px] border-collapse text-[15px] leading-normal">
              <thead className="bg-ink text-white">
                <tr>
                  {["Pass", "Connects", "Remember it as"].map((h) => (
                    <th key={h} scope="col" className="px-3.5 py-3 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PASSES.map(([pass, connects, remember]) => (
                  <tr key={pass} className="[&>*]:border-b-[1.5px] [&>*]:border-[#E4E0D5] [&>*]:px-3.5 [&>*]:py-3 [&>*]:text-left [&>*]:align-top">
                    <th scope="row" className="font-display text-lg font-extrabold">{pass}</th>
                    <td>{connects}</td>
                    <td>{remember}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <H2 id={slug(TOC[1])}>Zoji La</H2>
          <p>Zoji La carries the Srinagar–Leh highway (NH-1) from the Kashmir Valley into Ladakh, just past Sonamarg. Heavy snow closes it for part of every winter, which is why the all-weather Zojila tunnel is being built beneath it.</p>

          <H2 id={slug(TOC[2])}>Banihal Pass</H2>
          <p>Banihal crosses the Pir Panjal range and links the Jammu region with the Kashmir Valley. Traffic goes through tunnels rather than over the top: the Jawahar Tunnel, opened in 1956, and the newer Banihal–Qazigund road tunnel, opened in 2021.</p>

          <div id={slug(TOC[3])} className="flex scroll-mt-6 -rotate-[0.6deg] items-start gap-3.5 rounded-[26px] border-[3px] border-ink bg-pink px-6 py-[22px]">
            <span className="shrink-0 rounded-full bg-ink px-3 py-1 text-xs font-extrabold tracking-[0.1em] text-pink">EXAM TRAP</span>
            <p className="text-[17px] leading-relaxed font-semibold">Khardung La shows up as an option a lot. It&apos;s in Ladakh, near Leh, so it&apos;s never the answer for &ldquo;connects Jammu and Kashmir&rdquo;.</p>
          </div>

          <H2 id={slug(TOC[4])}>Pir Panjal &amp; Sinthan Top</H2>
          <p>Pir Ki Gali, on the Pir Panjal range, is the high point of the Mughal Road between Shopian in the Valley and the Poonch–Rajouri belt. Sinthan Top links Anantnag district with Kishtwar.</p>

          <div className="flex flex-col gap-2 rounded-[26px] bg-ink px-6 py-[22px] text-white">
            <span className="text-xs font-extrabold tracking-[0.14em] text-lime">CHINU&apos;S CHEAT CODE</span>
            <p className="font-serif text-[30px] leading-[1.15] italic">Banihal: Jammu to the Valley. Zoji La: the Valley to Ladakh. Mughal Road: Shopian to Poonch.</p>
          </div>

          <div id={slug(TOC[5])} className="flex scroll-mt-6 flex-col gap-3.5 rounded-[28px] border-[3px] border-ink bg-white p-6 shadow-hard">
            <span className="text-xs font-extrabold tracking-[0.14em]">QUICK CHECK</span>
            <h3 className="font-display text-[26px] leading-[1.1] font-extrabold tracking-[-0.03em]">The Mughal Road crosses the Pir Panjal at which pass?</h3>
            <div className="flex flex-wrap gap-2.5">
              {CHECK_OPTS.map((o) => {
                const right = pick !== null && o === CHECK_RIGHT;
                const wrong = pick === o && o !== CHECK_RIGHT;
                return (
                  <button
                    key={o}
                    type="button"
                    disabled={pick !== null}
                    onClick={() => setPick(o)}
                    className={`min-h-12 cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-[15px] font-extrabold disabled:cursor-default ${right ? "bg-lime shadow-hard-sm" : wrong ? "bg-pink line-through" : "bg-white"}`}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
            {pick !== null && (
              <p className="text-base" aria-live="polite">
                <strong>{pick === CHECK_RIGHT ? "ate." : "close one."}</strong> Pir Ki Gali is the high point of the Mughal Road between Shopian and Poonch.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3.5 border-t-[3px] border-ink pt-[22px]">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                aria-pressed={learned}
                onClick={() => setLearned(!learned)}
                className={`min-h-14 cursor-pointer rounded-full border-[3px] border-ink px-[22px] font-display text-lg font-extrabold ${learned ? "bg-lime" : "bg-white shadow-[4px_4px_0_#0B0B0F]"}`}
              >
                {learned ? "learned ✓" : "mark as learned"}
              </button>
              {learned && <span className="anim-pop rounded-2xl border-[3px] border-ink bg-lime px-3.5 py-1.5 font-display text-lg font-extrabold shadow-hard-sm">+20 aura. lore unlocked.</span>}
            </div>
            <Link href="/quiz?mode=practice&topic=Passes" className="flex h-[58px] items-center gap-3 rounded-full bg-ink pr-2 pl-[22px] font-display text-[19px] font-extrabold text-lime">
              practise passes · 10 Qs <ArrowCircle size={42} bg="#D4FF3F" color="#0B0B0F" />
            </Link>
          </div>
          <div className="flex flex-wrap justify-between gap-3 text-[15px] font-extrabold">
            <ToastButton message={notWritten("Lakes: Wular, Dal, Manasbal")} action={PRACTISE_GEO} className="underline underline-offset-[3px]">← Lakes: Wular, Dal, Manasbal</ToastButton>
            <ToastButton message={notWritten("Mountain ranges")} action={PRACTISE_GEO} className="underline underline-offset-[3px]">Mountain ranges →</ToastButton>
          </div>
        </article>
      </div>

      <SiteFooter />
    </div>
  );
}
