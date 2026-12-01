"use client";

import Link from "next/link";
import { Accent, CARD, H2, Icon, Kicker, Lede, MAIN, PILL, Title } from "@/components/admin";
import { COVERAGE, IMPORT_FILE, SAMPLE_LOG, SEED_QUESTIONS, SPEND, THIN_BELOW, type LogEntry } from "@/data/admin";
import { useAdmin } from "@/lib/admin";

const STAT = "flex flex-col gap-1 rounded-[22px] border-[2.5px] border-ink bg-white p-[18px]";
const STAT_LABEL = "text-xs font-extrabold tracking-[0.12em]";
const STAT_BIG = "font-display text-5xl leading-[1.05] font-extrabold tracking-[-0.05em]";
const STAT_NOTE = "text-sm font-bold text-zinc-700";
const COUNT_WORDS = ["Nothing needs", "One thing needs", "Two things need", "Three things need"];

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const plural = (n: number, word: string) => `${word}${n === 1 ? "" : "s"}`;

function ago(entry: LogEntry, now: number) {
  if (!entry.at) return entry.when;
  const mins = Math.floor((now - entry.at) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  return hours < 24 ? `${hours} ${plural(hours, "hour")} ago` : `${Math.floor(hours / 24)} ${plural(Math.floor(hours / 24), "day")} ago`;
}

export default function OverviewView() {
  const { questions, bankTotal, waiting, flaggedLeft, bulk, log } = useAdmin();
  const reports = waiting("reports");
  const held = waiting("held");

  const needs = [
    {
      show: flaggedLeft > 0, href: "/admin/import", kicker: "PDF READY", big: flaggedLeft, title: IMPORT_FILE.name.replace(".pdf", ""),
      detail: bulk
        ? `The ${IMPORT_FILE.clean} clean questions are in. ${flaggedLeft} flagged ${plural(flaggedLeft, "one")} still need you.`
        : `${IMPORT_FILE.found} questions pulled out. ${IMPORT_FILE.clean} look clean, ${flaggedLeft} ${flaggedLeft === 1 ? "is" : "are"} flagged for you to check.`,
      cta: "review the import", look: "-rotate-[0.6deg] bg-lime",
    },
    {
      show: reports > 0, href: "/admin/review", kicker: "STUDENT REPORTS", big: reports, title: `${plural(reports, "question")} reported`,
      detail: "Most common reason: “two options look right”. All of them are hidden from mocks until you decide.",
      cta: "open reports", look: "rotate-[0.5deg] bg-pink",
    },
    {
      show: held > 0, href: "/admin/review?tab=held", kicker: "AI CHECK FAILED", big: held, title: `AI ${plural(held, "question")} held back`,
      detail: "The answer checker could not match them to your material, so no student has seen them.",
      cta: "look at them", look: "bg-white",
    },
  ].filter((n) => n.show);

  // Questions added or removed here move the sample subject counts.
  const shift = (subject: string) =>
    questions.filter((q) => q.subject === subject).length - SEED_QUESTIONS.filter((q) => q.subject === subject).length;
  const cover = COVERAGE.map(([label, base]) => ({ label, n: Math.max(0, base + shift(label)) }));
  const biggest = Math.max(...cover.map((c) => c.n));
  const spent = Math.round((SPEND.used / SPEND.cap) * 100);
  const recent = [...log, ...SAMPLE_LOG].slice(0, 4);
  const now = log[0]?.at ? Math.max(Date.now(), log[0].at) : 0;

  return (
    <main className={`${MAIN} gap-8`}>
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <Kicker>ADMIN · OVERVIEW</Kicker>
          <Title>the <Accent>control</Accent> room</Title>
          <Lede>Every question students see starts here. {COUNT_WORDS[needs.length]} you today.</Lede>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/questions/new" className={`${PILL} bg-lime shadow-[4px_4px_0_#0B0B0F]`}><Icon name="plus" stroke={2.6} />Add a question</Link>
          <Link href="/admin/import" className={`${PILL} bg-white`}><Icon name="upload" stroke={2.2} />Import a PDF</Link>
        </div>
      </header>

      <section aria-labelledby="ad-needs" className="flex flex-col gap-3.5">
        <h2 id="ad-needs" className={H2}>needs you</h2>
        {needs.length === 0 ? (
          <p className="rounded-3xl border-[2.5px] border-dashed border-ink bg-white p-6 text-center font-serif text-[26px] italic">all clear. nothing is waiting on you.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-3.5">
            {needs.map((t) => (
              <Link key={t.kicker} href={t.href} className={`flex min-h-[210px] flex-col gap-2.5 rounded-3xl border-[2.5px] border-ink px-5 py-[18px] shadow-hard ${t.look}`}>
                <span className="flex items-center justify-between gap-2.5">
                  <span className="text-xs font-extrabold tracking-[0.12em]">{t.kicker}</span>
                  <span className="font-display text-[40px] leading-none font-extrabold tracking-[-0.05em]">{t.big}</span>
                </span>
                <span className="font-display text-[22px] leading-[1.1] font-extrabold tracking-[-0.02em]">{t.title}</span>
                <span className="text-sm leading-[1.45] font-semibold">{t.detail}</span>
                <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-extrabold">{t.cta} <Icon name="arrow" size={16} stroke={2.6} /></span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="ad-nums" className="flex flex-col gap-3.5">
        <h2 id="ad-nums" className={H2}>today, in numbers</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-3.5">
          <div className={STAT}>
            <span className={STAT_LABEL}>QUESTIONS IN THE BANK</span>
            <span className={STAT_BIG}>{bankTotal.toLocaleString("en-IN")}</span>
            <span className={STAT_NOTE}>+64 this week · 312 from PYQs</span>
          </div>
          <div className={STAT}>
            <span className={STAT_LABEL}>AI MOCKS MADE TODAY</span>
            <span className={STAT_BIG}>183</span>
            <span className={STAT_NOTE}>by 121 students · 3,140 questions</span>
          </div>
          <div className={`${STAT} gap-2`}>
            <span className={STAT_LABEL}>AI SPEND THIS MONTH</span>
            <span className="flex flex-wrap items-baseline gap-1.5 font-display font-extrabold tracking-[-0.05em]">
              <span className="text-5xl leading-[1.05]">{rupees(SPEND.used)}</span>
              <span className="text-xl text-zinc-600">/ {rupees(SPEND.cap)}</span>
            </span>
            <span role="img" aria-label={`${spent} percent of the monthly cap used`} className="block h-3.5 overflow-hidden rounded-full border-2 border-ink bg-cream">
              <span className="anim-grow block h-full bg-lime" style={{ width: `${spent}%` }} />
            </span>
            <span className={STAT_NOTE}>about ₹16 per AI mock · on track</span>
          </div>
          <div className="flex flex-col gap-1 rounded-[22px] bg-ink p-[18px] text-white">
            <span className={`${STAT_LABEL} text-zinc-400`}>REPORTED BY STUDENTS</span>
            <span className={`${STAT_BIG} text-pink`}>0.3%</span>
            <span className="text-sm font-bold text-zinc-300">of questions served this week</span>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-6">
        <section aria-labelledby="ad-cover" className={`${CARD} flex min-w-0 flex-[3_1_420px] flex-col gap-4 p-[22px]`}>
          <div className="flex flex-col gap-1">
            <h2 id="ad-cover" className={H2}>bank coverage</h2>
            <p className="text-sm font-semibold text-zinc-700">Thin subjects make the AI lean on less of your material. Feed them first.</p>
          </div>
          <div className="flex flex-col gap-2.5">
            {cover.map((c) => {
              const thin = c.n < THIN_BELOW;
              return (
                <div key={c.label} className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
                  <span className="basis-[150px] text-[15px] font-extrabold">{c.label}</span>
                  <span className="h-4 flex-[1_1_160px] overflow-hidden rounded-full border-2 border-ink bg-cream">
                    <span className={`anim-grow block h-full ${thin ? "bg-orange" : "bg-lime"}`} style={{ width: `${Math.max(4, Math.round((c.n / biggest) * 100))}%` }} />
                  </span>
                  <span className="min-w-11 text-right font-display text-lg font-extrabold">{c.n.toLocaleString("en-IN")}</span>
                  {thin && <span className="rounded-full border-2 border-ink bg-orange px-2 py-0.5 text-[11px] font-extrabold tracking-[0.08em]">THIN</span>}
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="ad-recent" className="flex min-w-0 flex-[2_1_320px] flex-col gap-3">
          <h2 id="ad-recent" className={H2}>lately</h2>
          <ul className="flex flex-col gap-2.5">
            {recent.map((r, i) => (
              <li key={`${r.at ?? i}-${r.text}`} className="flex items-start gap-3 rounded-[18px] border-2 border-ink bg-white px-3.5 py-3">
                <span aria-hidden="true" className="mt-[5px] size-3 shrink-0 rounded-full border-2 border-ink" style={{ background: r.color }} />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[15px] leading-[1.4] font-bold">{r.text}</span>
                  <span className="text-[13px] font-semibold text-zinc-600">{ago(r, now)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
