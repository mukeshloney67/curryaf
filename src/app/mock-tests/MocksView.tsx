"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Gate from "@/components/Gate";
import { Breadcrumb, SiteFooter, SiteNav } from "@/components/site";
import { toast } from "@/components/toast";
import { ArrowCircle, Chinu, Grain } from "@/components/ui";
import { EXAMS } from "@/data/sample";
import { api, errorText, useApi } from "@/lib/api";
import { setQuery, WithQuery } from "@/lib/query";
import { showSection } from "@/lib/scroll";
import type { MocksList } from "@/lib/types";
import { usePublic } from "@/lib/user";

type Mock = MocksList["mocks"][number];
type Live = NonNullable<MocksList["live"]>;

const TYPES: [string, string][] = [["all", "All"], ["full", "Full"], ["sectional", "Sectional"], ["pyq", "PYQ"]];
const TYPE_NAME: Record<string, string> = { full: "Full", sectional: "Sectional", pyq: "PYQ" };
const TYPE_BG: Record<string, string> = { full: "#FFFFFF", sectional: "#D4FF3F", pyq: "#2F5BFF" };
const SECTION_COLORS = ["#D4FF3F", "#FF8AD1", "#B9A6FF", "#2F5BFF", "#FF6A2B", "#7CF0FF"];

/** Marks come in quarters, from negative marking. */
const marks = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ""));

function paletteClass(n: number) {
  if (n === 19) return "bg-ink border-ink text-lime";
  if (n === 6 || n === 13) return "bg-lilac border-ink text-ink";
  if (n === 10) return "bg-pink border-ink text-ink";
  if (n < 19) return "bg-lime border-ink text-ink";
  return "bg-transparent border-zinc-400 text-zinc-600";
}

/** Days, hours and minutes until a moment, ticking every 15 seconds. */
function useUntil(iso: string) {
  const at = Date.parse(iso);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);
  const mins = Math.max(0, Math.ceil((at - now) / 60_000));
  return { d: Math.floor(mins / 1440), h: Math.floor((mins % 1440) / 60), m: mins % 60, past: at <= now };
}

function Countdown({ at }: { at: string }) {
  const { d, h, m } = useUntil(at);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="grid grid-cols-3 gap-2" role="img" aria-label={`Starts in ${d} days ${h} hours ${m} minutes`}>
      {[[pad(d), "DAYS"], [pad(h), "HOURS"], [pad(m), "MINS"]].map(([v, l]) => (
        <div key={l} className="flex flex-col items-center rounded-2xl border-[1.5px] border-zinc-700 bg-zinc-900 p-2.5">
          <span className="font-display text-[34px] leading-none font-extrabold text-lime">{v}</span>
          <span className="text-[11px] font-bold text-zinc-400">{l}</span>
        </div>
      ))}
    </div>
  );
}

export default function MocksView() {
  return (
    <Gate fallback={<div className="min-h-screen bg-lilac" aria-busy="true" />}>
      {() => <WithQuery>{(query) => <Mocks examParam={query.get("exam")} />}</WithQuery>}
    </Gate>
  );
}

function Mocks({ examParam }: { examParam: string | null }) {
  const { data, mutate } = useApi<MocksList>("/api/mocks");
  const info = usePublic();
  const [type, setType] = useState("all");
  const examFilters = ["All exams", ...(info?.exams.length ? info.exams : EXAMS)];
  const exam = examParam && examFilters.includes(examParam) ? examParam : "All exams";
  const setExam = (e: string) => setQuery("exam", e === "All exams" ? null : e);
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [seatBusy, setSeatBusy] = useState(false);

  const all = data?.mocks ?? [];
  const taken = all.filter((t) => t.result);
  // The report opens on the mock picked, else the latest one taken.
  const report = all.find((t) => t.id === reportFor && t.result) ?? [...taken].sort((a, b) => b.result!.finishedAt.localeCompare(a.result!.finishedAt))[0] ?? null;
  const mine = report?.result ?? null;
  const tests = all.filter((t) => type === "all" || t.type === type).filter((t) => exam === "All exams" || t.exam === exam || t.exam === "Any");
  const noOwnMock = exam !== "All exams" && !all.some((t) => t.exam === exam);
  const live = data?.live ?? null;

  async function reserve(l: Live) {
    setSeatBusy(true);
    try {
      const next = await api<Live>(`/api/mocks/${encodeURIComponent(l.id)}/seat`, { method: l.reserved ? "DELETE" : "PUT" });
      await mutate((d) => (d ? { ...d, live: next } : d), { revalidate: false });
      toast(l.reserved ? "seat released. you can reserve again any time before it starts." : "seat reserved. see you on Sunday.");
    } catch (e) {
      toast(errorText(e));
    } finally {
      setSeatBusy(false);
    }
  }
  function openReport(id: string) {
    setReportFor(id);
    showSection("report");
  }

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav active="Mock Tests" />

      <header className="relative overflow-hidden border-b-[3px] border-ink bg-lilac">
        <Grain id="grain-mocks" opacity={0.18} />
        <div className="page-wrap relative flex flex-wrap items-center justify-between gap-12 pt-10 pb-[70px]">
          <div className="flex min-w-0 flex-[1_1_560px] flex-col">
            <div className="mb-3.5"><Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Mock Tests" }]} /></div>
            <h1 className="flex flex-col">
              <span className="-ml-[0.03em] font-display text-[clamp(150px,19vw,280px)] leading-[0.78] font-extrabold tracking-[-0.08em]">mocks</span>
              <span className="mt-2 font-serif text-[clamp(48px,6vw,88px)] leading-[0.95] font-normal italic">that feel like exam day.</span>
            </h1>
            <p className="mt-[22px] max-w-[540px] text-[19px] leading-normal font-medium">Full-length tests on the latest JKSSB pattern, with a real timer, negative marking and a report that shows exactly where you lost marks.</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <span className="rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-lime">real timer</span>
              {["negative marking", "all-J&K rank", "section-wise report"].map((c) => (
                <span key={c} className="rounded-full border-[2.5px] border-ink bg-white px-4 py-1.5 text-sm font-extrabold">{c}</span>
              ))}
            </div>
          </div>

          <div className="relative min-w-0 flex-[0_1_420px] pt-[30px]">
            <Chinu width={92} fill="#D4FF3F" className="anim-wiggle absolute -top-[18px] -left-[26px] z-[2]" />
            <LiveCard live={live} loading={!data} busy={seatBusy} paid={data ? data.plan.tier !== "free" : false} onReserve={reserve} />
          </div>
        </div>
      </header>

      <section id="pick" className="page-wrap scroll-mt-4 pt-[60px] pb-[70px]">
        <div className="mb-[26px] flex flex-wrap items-end justify-between gap-5">
          <h2 className="font-display text-[clamp(44px,6vw,84px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
            pick your <span className="font-serif font-normal tracking-[-0.01em] italic">mock</span>
          </h2>
          <div className="flex gap-1.5 rounded-full border-[2.5px] border-ink bg-white p-[5px]" role="group" aria-label="Test type">
            {TYPES.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setType(id)} aria-pressed={type === id} className={`min-h-10 cursor-pointer rounded-full px-4 text-sm font-extrabold ${type === id ? "bg-ink text-lime" : "text-ink"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mb-[30px] flex flex-wrap gap-2" role="group" aria-label="Exam">
          {examFilters.map((e) => (
            <button key={e} type="button" onClick={() => setExam(e)} aria-pressed={exam === e} className={`min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-[15px] font-extrabold ${exam === e ? "-rotate-2 bg-ink text-white" : "bg-white text-ink"}`}>
              {e}
            </button>
          ))}
        </div>

        {!data && <p className="font-serif text-[28px] italic" aria-busy="true">loading the mocks…</p>}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-5">
          {tests.map((t) => <MockCard key={t.id} t={t} freePerMonth={data!.freeFullPerMonth} onReport={() => openReport(t.id)} />)}
        </div>
        {data && tests.length === 0 && <p className="mt-2.5 font-serif text-[28px] italic">nothing here yet. new mocks are added as they&apos;re checked.</p>}
        {data && noOwnMock && tests.length > 0 && <p className="mt-5 font-serif text-[28px] italic">no {exam} mock of its own yet. these ones work for every exam.</p>}
      </section>

      <section aria-labelledby="weak-spot-promo" className="border-y-[3px] border-ink bg-orange">
        <div className="page-wrap flex flex-wrap items-center justify-between gap-8 py-[60px]">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-3.5">
            <span className="-rotate-2 self-start rounded-full bg-ink px-3.5 py-1.5 text-xs font-extrabold tracking-[0.14em] text-orange">NEW · WEAK SPOT MOCK</span>
            <h2 id="weak-spot-promo" className="flex flex-col">
              <span className="font-serif text-[clamp(40px,4.4vw,64px)] leading-[0.95] font-normal italic">where does</span>
              <span className="font-display text-[clamp(72px,9vw,140px)] leading-[0.8] font-extrabold tracking-[-0.07em]">it hurt?</span>
            </h2>
            <p className="max-w-[520px] text-lg leading-normal font-semibold">Type the topic that keeps beating you, pick 5 to 60 questions, and get a fresh timed mock on exactly that.</p>
          </div>
          <div className="flex flex-col items-start gap-3">
            <div className="flex flex-wrap gap-2 text-sm font-extrabold">
              {[["5–9 Qs", "5 min"], ["20–29 Qs", "15 min"], ["50–60 Qs", "30 min"]].map(([q, m]) => (
                <span key={q} className="rounded-2xl border-[2.5px] border-ink bg-white px-3 py-2">{q} · <span className="font-display">{m}</span></span>
              ))}
            </div>
            <Link href="/weak-spot" className="flex h-16 items-center gap-3 rounded-full bg-ink pr-2 pl-6 font-display text-[21px] font-extrabold text-lime shadow-[4px_4px_0_#FFFFFF]">
              build my weak spot mock <ArrowCircle size={48} bg="#D4FF3F" color="#0B0B0F" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-ink text-white">
        <div className="page-wrap flex flex-wrap items-center gap-12 py-[90px]">
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4">
            <span className="text-xs font-extrabold tracking-[0.16em] text-lime">INSIDE A MOCK</span>
            <h2 className="font-display text-[clamp(44px,5.5vw,76px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
              just like the <span className="font-serif font-normal tracking-[-0.01em] text-lime italic">real hall.</span>
            </h2>
            <p className="max-w-[440px] text-[17px] leading-[1.55] text-zinc-300">Question palette, mark for review, section switching and a countdown that doesn't stop. Practise the exam-day routine, not just the questions.</p>
            <a href="#pick" onClick={(e) => { e.preventDefault(); showSection("pick"); }} className="flex h-14 items-center gap-3 self-start rounded-full bg-lime pr-[7px] pl-[22px] font-display text-[19px] font-extrabold text-ink">
              pick a mock to try it <ArrowCircle size={42} />
            </a>
            <div className="mt-2 flex flex-wrap gap-3.5 text-sm font-bold">
              {[["bg-lime border-white", "answered"], ["bg-lilac border-white", "marked"], ["bg-pink border-white", "skipped"], ["bg-transparent border-zinc-500", "not visited"]].map(([cls, label]) => (
                <span key={label} className="flex items-center gap-2"><span className={`size-[18px] rounded-md border-2 ${cls}`} />{label}</span>
              ))}
            </div>
          </div>
          <div role="img" aria-label="Preview of the exam screen: a question, its options, and the question palette." className="flex min-w-0 flex-[1_1_520px] rotate-1 flex-wrap gap-5 rounded-[34px] border-[3px] border-white bg-cream p-[22px] text-ink shadow-[8px_8px_0_#2F5BFF]">
            <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold">General Awareness · Q19</span>
                <span className="rounded-full bg-ink px-3 py-1.5 text-sm font-extrabold text-lime tabular-nums">01:42:18</span>
              </div>
              <div className="rounded-[20px] border-[2.5px] border-ink bg-white p-4 font-display text-xl leading-[1.15] font-extrabold tracking-[-0.02em]">Which treaty of 1846 made Gulab Singh the ruler of Jammu &amp; Kashmir?</div>
              <div className="flex flex-col gap-2 text-sm font-bold">
                <span className="rounded-full border-2 border-ink bg-white px-3.5 py-[9px]">a · Treaty of Lahore</span>
                <span className="rounded-full border-2 border-ink bg-lime px-3.5 py-[9px]">b · Treaty of Amritsar</span>
                <span className="rounded-full border-2 border-ink bg-white px-3.5 py-[9px]">c · Treaty of Bhyrowal</span>
              </div>
              <div className="mt-1 flex gap-2">
                <span className="flex-1 rounded-full border-2 border-ink bg-lilac p-[9px] text-center text-[13px] font-extrabold">mark for review</span>
                <span className="flex-1 rounded-full border-2 border-ink bg-ink p-[9px] text-center text-[13px] font-extrabold text-white">save &amp; next</span>
              </div>
            </div>
            <div className="flex min-w-0 flex-[0_1_220px] flex-col gap-2.5">
              <span className="text-sm font-extrabold">Question palette</span>
              <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
                {Array.from({ length: 40 }, (_, i) => i + 1).map((n) => (
                  <span key={n} className={`flex h-8 items-center justify-center rounded-lg border-2 text-xs font-extrabold ${paletteClass(n)}`}>{n}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="report" className="page-wrap scroll-mt-4 py-[90px]">
        <h2 className="mb-2.5 font-serif text-[clamp(48px,6.5vw,96px)] leading-[0.95] font-normal italic">after every mock</h2>
        {!report || !mine ? (
          <p className="max-w-[640px] text-lg font-semibold">
            Take any mock and your report lands here: the score, the marks lost to negative marking, and how you did section by section. Then review every answer.
          </p>
        ) : (
          <>
            <p className="mb-[34px] text-lg font-extrabold" aria-live="polite">Report: {report.title}</p>
            <div className="flex flex-wrap gap-5">
              <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1.5 rounded-[32px] border-[3px] border-ink bg-lime p-[26px] shadow-hard">
                <span className="text-xs font-extrabold tracking-[0.14em]">SCORE</span>
                <span className="font-display text-8xl leading-[0.85] font-extrabold tracking-[-0.07em]">{marks(mine.score)}</span>
                <span className="font-serif text-[26px] italic">
                  out of {report.questions}{mine.rank ? ` · #${mine.rank.rank} of ${mine.rank.of}${mine.retaken ? " on your first try" : ""}` : ""}
                </span>
              </div>
              <div className="flex min-w-0 flex-[1_1_240px] -rotate-[1.5deg] flex-col gap-1.5 rounded-[32px] border-[3px] border-ink bg-pink p-[26px] shadow-hard">
                <span className="text-xs font-extrabold tracking-[0.14em]">LOST TO NEGATIVE MARKING</span>
                <span className="font-display text-8xl leading-[0.85] font-extrabold tracking-[-0.07em]">{mine.wrong ? `−${marks(mine.wrong * data!.negative)}` : "0"}</span>
                <span className="text-[15px] font-semibold">{mine.wrong ? `${mine.wrong} ${mine.wrong === 1 ? "guess" : "guesses"} went wrong. Skip when unsure.` : "No wrong answers. Clean."}</span>
              </div>
              <div className="flex min-w-0 flex-[2_1_420px] flex-col gap-3.5 rounded-[32px] border-[3px] border-ink bg-white p-[26px] shadow-hard">
                <span className="text-xs font-extrabold tracking-[0.14em]">SECTION BY SECTION</span>
                {mine.sections.map((sec, i) => {
                  const v = sec.of ? Math.round((sec.right / sec.of) * 100) : 0;
                  return (
                    <div key={sec.label} className="flex items-center gap-3">
                      <span className="w-[150px] text-[15px] font-bold">{sec.label}</span>
                      <span className="block h-4 flex-1 overflow-hidden rounded-full border-2 border-ink">
                        <span className="block h-full" style={{ width: `${v}%`, background: SECTION_COLORS[i % SECTION_COLORS.length] }} />
                      </span>
                      <span className="w-12 text-right font-display text-lg font-extrabold">{v}%</span>
                    </div>
                  );
                })}
                <Link href={`/exam?sitting=${mine.attemptId}`} className="mt-1 flex min-h-11 items-center self-start rounded-full bg-ink px-[18px] text-sm font-extrabold text-lime">review every answer</Link>
              </div>
            </div>
            <p className="mt-[18px] text-[13px] text-zinc-600">
              From your latest sitting of this mock. Ranks count everyone&apos;s first sitting, so retakes don&apos;t move them.
            </p>
          </>
        )}
      </section>

      <SiteFooter />
    </div>
  );
}

function LiveCard({ live, loading, busy, paid, onReserve }: { live: Live | null; loading: boolean; busy: boolean; paid: boolean; onReserve: (l: Live) => void }) {
  const until = useUntil(live?.opensAt ?? new Date(0).toISOString());
  const CARD = "flex -rotate-2 flex-col gap-3.5 rounded-[34px] bg-ink px-6 pt-7 pb-6 text-white shadow-[7px_7px_0_#FF8AD1]";
  if (!live) {
    return (
      <div className={CARD} aria-busy={loading}>
        <span className="text-xs font-extrabold tracking-[0.14em] text-lime">ALL-J&amp;K LIVE MOCK</span>
        <h2 className="font-display text-[44px] leading-none font-extrabold tracking-[-0.05em]">every sunday</h2>
        <span className="text-[15px] text-zinc-300">{loading ? "…" : "The next live paper is being set. Check back soon."}</span>
      </div>
    );
  }
  const opens = new Date(live.opensAt);
  const when = opens.toLocaleString("en-IN", { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  const open = live.state === "open" || (live.state === "upcoming" && until.past);
  const canSit = live.reserved || paid;
  return (
    <div className={CARD}>
      <span className="flex items-center gap-2 self-end rounded-full bg-pink px-[11px] py-1.5 text-[11px] font-extrabold tracking-[0.14em] text-ink">
        <span className="anim-pulse block size-2 rounded-full bg-ink" />
        {open ? "LIVE NOW" : `${live.seats} ${live.seats === 1 ? "SEAT" : "SEATS"} RESERVED`}
      </span>
      <span className="text-xs font-extrabold tracking-[0.14em] text-lime">ALL-J&amp;K LIVE MOCK</span>
      <h2 className="font-display text-[44px] leading-none font-extrabold tracking-[-0.05em]">{open ? "it's on" : "this sunday"}</h2>
      <span className="text-[15px] text-zinc-300">Same paper, same time, for everyone across J&amp;K. One live rank list. Opens {when} IST.</span>
      {!open && <Countdown at={live.opensAt} />}
      {open && canSit ? (
        <Link href={`/exam?id=${encodeURIComponent(live.id)}`} className="mt-1 flex h-14 items-center justify-between rounded-full bg-lime pr-[7px] pl-[22px] font-display text-[19px] font-extrabold text-ink">
          start the live mock <ArrowCircle size={42} />
        </Link>
      ) : paid && !open ? (
        <span className="mt-1 text-sm font-bold text-zinc-300">Your plan includes it: no seat needed. Just show up.</span>
      ) : (
        <button type="button" aria-pressed={live.reserved} disabled={busy} onClick={() => onReserve(live)} className="mt-1 flex h-14 cursor-pointer items-center justify-between rounded-full bg-lime pr-[7px] pl-[22px] font-display text-[19px] font-extrabold text-ink disabled:opacity-60">
          {live.reserved ? "seat reserved ✓" : open ? "grab a seat and start" : "reserve my seat"} <ArrowCircle size={42} />
        </button>
      )}
      {live.reserved && !open && <span className="text-xs font-bold text-zinc-400">Tap again to give your seat back.</span>}
    </div>
  );
}

function MockCard({ t, freePerMonth, onReport }: { t: Mock; freePerMonth: number; onReport: () => void }) {
  const dark = t.type === "pyq";
  const r = t.result;
  const href = `/exam?id=${encodeURIComponent(t.id)}`;
  return (
    <article className="relative flex min-h-[290px] flex-col gap-2 rounded-[30px] border-[3px] border-ink p-6 shadow-hard" style={{ background: TYPE_BG[t.type] ?? "#FFFFFF", color: dark ? "#FFFFFF" : "#0B0B0F" }}>
      {t.state === "pro" && (
        <span className="absolute -top-3.5 right-[18px] rotate-6 rounded-full border-[3px] border-ink bg-lime px-3 py-[3px] font-display text-[15px] font-extrabold text-ink">PRO</span>
      )}
      <div className="flex flex-wrap gap-1.5">
        <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold tracking-[0.08em] ${dark ? "bg-white text-ink" : "bg-ink text-white"}`}>{TYPE_NAME[t.type] ?? t.type}</span>
        <span className="rounded-full border-2 border-current px-2.5 py-0.5 text-xs font-extrabold tracking-[0.08em]">{t.exam === "Any" ? "ALL EXAMS" : t.exam.toUpperCase()}</span>
      </div>
      <h3 className="mt-1.5 font-display text-[28px] leading-[1.02] font-extrabold tracking-[-0.03em]">{t.title}</h3>
      <span className="text-sm font-semibold opacity-85">{t.meta}</span>

      {t.state === "open" && (
        <Link href={href} className="mt-auto flex h-12 items-center gap-2.5 self-start rounded-full bg-ink pr-1.5 pl-[18px] font-display text-[17px] font-extrabold text-lime">
          carry on{t.secondsLeft !== null ? ` · ${Math.ceil(t.secondsLeft / 60)} min left` : ""} <ArrowCircle size={36} bg="#D4FF3F" color="#0B0B0F" />
        </Link>
      )}
      {t.state === "done" && r && (
        <>
          <div className="mt-auto flex items-end justify-between gap-3 border-t-2 border-dashed border-current pt-3">
            <span className="flex flex-col">
              <span className="text-[11px] font-extrabold tracking-[0.12em]">YOUR SCORE</span>
              <span className="font-display text-[40px] leading-none font-extrabold tracking-[-0.05em]">{marks(r.score)}<span className="text-lg">/{t.questions}</span></span>
            </span>
            {r.rank && (
              <span className="flex flex-col items-end">
                <span className="text-[11px] font-extrabold tracking-[0.12em]">{r.retaken ? "FIRST-TRY RANK" : "J&K RANK"}</span>
                <span className="font-serif text-[32px] leading-none italic">#{r.rank.rank}<span className="text-base not-italic"> of {r.rank.of}</span></span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onReport} className="flex min-h-11 cursor-pointer items-center rounded-full border-[2.5px] border-ink bg-white px-[18px] text-sm font-extrabold text-ink">see report</button>
            {t.startable && <Link href={href} className={`flex min-h-11 items-center rounded-full px-[18px] text-sm font-extrabold ${dark ? "bg-white text-ink" : "bg-ink text-lime"}`}>take it again</Link>}
          </div>
        </>
      )}
      {t.state === "new" && (
        <Link href={href} className="mt-auto flex h-12 items-center gap-2.5 self-start rounded-full bg-ink pr-1.5 pl-[18px] font-display text-[17px] font-extrabold text-lime">
          start · {t.minutes} min <ArrowCircle size={36} bg="#D4FF3F" color="#0B0B0F" />
        </Link>
      )}
      {t.state === "pro" && (
        <Link href={t.exam === "Any" ? "/pricing" : `/checkout?plan=pack&exam=${encodeURIComponent(t.exam)}`} className="mt-auto flex min-h-[46px] items-center gap-2 self-start rounded-full border-[2.5px] border-current px-[18px] text-sm font-extrabold">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          {t.exam === "Any" ? "unlock with Pro" : `unlock with Pro or the ${t.exam} pack`}
        </Link>
      )}
      {t.state === "limit" && (
        <div className="mt-auto flex flex-col gap-2">
          <span className="text-sm font-bold">The free plan includes {freePerMonth} full {freePerMonth === 1 ? "mock" : "mocks"} a month, and this month&apos;s is used.</span>
          <Link href="/pricing" className="flex min-h-11 items-center self-start rounded-full border-[2.5px] border-current px-[18px] text-sm font-extrabold">see Pro</Link>
        </div>
      )}
    </article>
  );
}
