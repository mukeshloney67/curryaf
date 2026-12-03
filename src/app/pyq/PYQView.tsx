"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteFooter, SiteNav } from "@/components/site";
import { Chinu } from "@/components/ui";
import { JK_TOPICS, PYQ_EXAMS, STATIC_TOPICS } from "@/data/sample";
import { errorText, useApi, useDebounced } from "@/lib/api";
import { practiceHref, setQuery, WithQuery } from "@/lib/query";
import type { PyqData, PyqPaper, PyqSearch } from "@/lib/types";
import { unlocks, useMe, usePlan, usePublic } from "@/lib/user";

const TOPIC_COLORS = ["#D4FF3F", "#FFFFFF", "#FF8AD1", "#B9A6FF", "#FFFFFF", "#D4FF3F", "#FF6A2B", "#FFFFFF"];

/** Practice topics, J&K and Static GK taking turns, so an empty library still shows a mix. */
const TOPICS = Array.from({ length: Math.max(JK_TOPICS.length, STATIC_TOPICS.length) }, (_, i) => [
  JK_TOPICS[i] && { key: `jk:${JK_TOPICS[i].id}`, subject: "J&K GK", name: JK_TOPICS[i].name, set: undefined },
  STATIC_TOPICS[i] && { key: `static:${STATIC_TOPICS[i].id}`, subject: "Static GK", name: STATIC_TOPICS[i].name, set: "static" as const },
]).flat().filter((t) => !!t);

/** Marks can come in quarters, from negative marking. */
const marks = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ""));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function SearchHits({ items }: { items: PyqSearch["hits"] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((x) => (
        <li key={x.id} className="rounded-[16px] border-2 border-ink bg-cream px-4 py-3 text-ink">
          <span className="block text-sm font-extrabold">{x.text}</span>
          <span className="mt-1 block text-sm leading-normal">
            {x.answer && <strong>{x.answer}. </strong>}
            {x.why}
            {x.locked && <> <Link href="/pricing" className="font-extrabold underline underline-offset-2">see Pro</Link></>}
          </span>
          {(x.exam || x.year) && <span className="mt-1 block text-xs font-bold text-zinc-600">{[x.exam, x.year].filter(Boolean).join(" · ")}</span>}
        </li>
      ))}
    </ul>
  );
}

function Search() {
  const [search, setSearch] = useState("");
  const typed = search.trim();
  const term = useDebounced(typed, 250);
  const { data, error } = useApi<PyqSearch>(term.length >= 2 ? `/api/pyq/search?q=${encodeURIComponent(term)}` : null, { keepPreviousData: true });
  const status =
    typed.length < 2 ? "type two letters or more."
    : error ? errorText(error)
    : !data ? "searching…"
    : data.hits.length === 0 ? `nothing for “${data.q}” in the past papers yet.`
    : `${data.hits.length === 20 ? "the top 20" : data.hits.length} found for “${data.q}”`;

  return (
    <>
      <label htmlFor="pyq-search" className="text-[15px] font-extrabold">search every past question</label>
      <div className="relative">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#52525B" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true" className="absolute top-1/2 left-5 -translate-y-1/2">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <input
          id="pyq-search"
          type="search"
          placeholder="try “Zoji La” or “Article 370”"
          value={search}
          maxLength={80}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-full border-[3px] border-white bg-white py-[18px] pr-5 pl-[52px] text-[17px] font-semibold text-ink focus:outline-[3px] focus:outline-offset-[3px] focus:outline-lime"
        />
      </div>
      {typed && (
        <div className="flex max-h-[340px] flex-col gap-2 overflow-auto" aria-live="polite">
          <span className="text-[13px] font-bold text-zinc-300">{status}</span>
          {typed.length >= 2 && data && data.hits.length > 0 && <SearchHits items={data.hits} />}
        </div>
      )}
    </>
  );
}

/** A paper's questions with the right option ticked, for reading rather than sitting. */
function PaperAnswers({ id }: { id: string }) {
  const { data, error } = useApi<PyqPaper>(`/api/pyq/${encodeURIComponent(id)}`);
  if (error) {
    return (
      <p className="anim-in w-full text-sm font-bold">
        {errorText(error)} {error.status === 402 && <Link href="/pricing" className="underline underline-offset-2">see pricing</Link>}
      </p>
    );
  }
  if (!data) return <p className="w-full text-[13px] font-bold text-zinc-600" aria-busy="true">loading the paper…</p>;
  return (
    <ol className="anim-in flex max-h-[560px] w-full flex-col gap-2 overflow-auto" aria-label={`${data.title}, with answers`}>
      {data.questions.map((q, i) => (
        <li key={q.id} className="rounded-[16px] border-2 border-ink bg-cream px-4 py-3">
          <span className="block text-sm font-extrabold">{i + 1}. {q.text}</span>
          <ul className="mt-1.5 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-x-3 gap-y-1 text-sm">
            {q.options.map((o, j) => (
              <li key={j} className={j === q.correct ? "font-extrabold" : ""}>
                {j === q.correct ? "✓ " : ""}{o}
                {j === q.correct && <span className="sr-only"> (right answer)</span>}
              </li>
            ))}
          </ul>
          {q.why && <span className="mt-1.5 block text-sm leading-normal text-zinc-700">{q.why}</span>}
          {q.correct === null && <span className="mt-1.5 block text-sm font-bold text-zinc-600">Answer shows once you&apos;ve finished the test it&apos;s in.</span>}
        </li>
      ))}
    </ol>
  );
}

export default function PYQView() {
  return <WithQuery>{(query) => <PYQ asked={query.get("exam")} />}</WithQuery>;
}

function PYQ({ asked }: { asked: string | null }) {
  const info = usePublic();
  const { profile, loading } = useMe();
  const [plan] = usePlan();
  const [browsing, setBrowsing] = useState<string | null>(null);

  const base = info?.exams.length ? info.exams : PYQ_EXAMS;
  const [listed, setListed] = useState<string[]>([]);
  const examList = [...new Set([...base, ...listed])];
  const mine = profile?.exam;
  const exam = asked ?? (mine && examList.includes(mine) ? mine : examList[0]);
  const { data: fetched } = useApi<PyqData>(loading ? null : `/api/pyq?exam=${encodeURIComponent(exam)}`, {
    keepPreviousData: true,
    onSuccess: (d) => setListed((l) => (d.exams.every((e) => l.includes(e)) ? l : [...new Set([...l, ...d.exams])])),
  });
  // While another exam loads, the old one's papers stay hidden rather than showing under the wrong name.
  const data = fetched?.exam === exam ? fetched : undefined;

  const counts = new Map((fetched?.byTopic ?? []).map((t) => [t.key, t.n]));
  const tiles = TOPICS.map((t) => ({ ...t, n: counts.get(t.key) ?? 0 })).sort((a, b) => b.n - a.n).slice(0, 8);
  const covered = unlocks(plan, exam);

  const pick = (e: string) => {
    setBrowsing(null);
    setQuery("exam", e);
  };

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav />

      <div className="bg-ink text-white">
        <header className="page-wrap relative flex flex-wrap items-end justify-between gap-10 border-t-[1.5px] border-zinc-800 pt-[46px] pb-[60px]">
          <div className="flex min-w-0 flex-[1_1_600px] flex-col">
            <span className="font-serif text-[clamp(40px,5vw,76px)] leading-[0.95] italic">the exam has a pattern.</span>
            <h1 className="-ml-[0.03em] font-display text-[clamp(130px,17vw,270px)] leading-[0.78] font-extrabold tracking-[-0.085em] text-lime">PYQs</h1>
            <span className="self-end font-serif text-[clamp(40px,5vw,76px)] leading-[0.95] italic">show it.</span>
            <p className="mt-[22px] max-w-[560px] text-[19px] leading-normal text-zinc-300">
              Previous JKSSB papers, sorted by exam, year and topic. Solve them timed like the real thing, or browse with answers and explanations.
            </p>
          </div>
          <div className="relative flex min-w-0 flex-[1_1_380px] flex-col gap-2.5">
            <Chinu width={84} mood="grin" decorative className="anim-wiggle absolute right-1.5 -top-[94px]" />
            <Search />
          </div>
        </header>
      </div>

      <section className="page-wrap pt-14 pb-10">
        <div role="group" aria-label="Exam" className="mb-7 flex flex-wrap items-center gap-2.5">
          <span className="mr-1.5 font-serif text-[28px] italic">pick the exam:</span>
          {examList.map((e) => {
            const on = exam === e;
            return (
              <button
                key={e}
                type="button"
                onClick={() => pick(e)}
                aria-pressed={on}
                className={`min-h-[46px] cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-[15px] font-extrabold ${on ? "-rotate-2 bg-ink text-lime shadow-[3px_3px_0_#FF8AD1]" : "bg-white text-ink"}`}
              >
                {e}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[2_1_600px] flex-col gap-3 rounded-[32px] border-[3px] border-ink bg-white p-6 shadow-hard" aria-busy={!data}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-[34px] font-extrabold tracking-[-0.04em]">{exam} papers</h2>
              {data && data.papers.length > 1 && <span className="text-sm font-bold text-zinc-600">newest first</span>}
            </div>
            {!data && <p className="py-4 text-[15px] font-bold text-zinc-600">loading papers…</p>}
            {data && data.papers.length === 0 && (
              <p className="rounded-[22px] border-[2.5px] border-dashed border-ink px-[18px] py-5 text-[15px] font-semibold">
                No {exam} papers in the library yet. Each one goes up here once it&apos;s been checked.
              </p>
            )}
            {data?.papers.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3.5 rounded-[22px] border-[2.5px] border-ink px-[18px] py-4">
                <span className="min-w-[92px] font-display text-[34px] leading-none font-extrabold tracking-[-0.05em]">{p.year ?? "—"}</span>
                <span className="flex flex-[1_1_200px] flex-col gap-0.5">
                  <span className="text-base font-extrabold">{p.title}</span>
                  <span className="text-[13px] font-semibold text-zinc-600">{p.meta}</span>
                </span>
                {p.score !== null && <span className="rounded-full border-2 border-ink bg-lime px-3 py-1 text-[13px] font-extrabold">solved · {marks(p.score)}/{p.total}</span>}
                {p.open && <span className="rounded-full border-2 border-ink bg-orange px-3 py-1 text-[13px] font-extrabold">in progress</span>}
                {p.locked && <span className="rounded-full border-2 border-ink bg-ink px-3 py-1 text-[13px] font-extrabold text-lime">PRO</span>}
                <span className="flex flex-wrap gap-2">
                  {p.locked ? (
                    <Link href="/pricing" className="flex min-h-11 items-center rounded-full bg-ink px-4 text-sm font-extrabold text-lime">unlock with Pro</Link>
                  ) : (
                    <>
                      <Link href={`/exam?id=${encodeURIComponent(p.id)}`} className="flex min-h-11 items-center rounded-full bg-ink px-4 text-sm font-extrabold text-lime">
                        {p.open ? "carry on" : p.score !== null ? "solve again" : "solve timed"}
                      </Link>
                      {!p.open && (
                        <button
                          type="button"
                          aria-expanded={browsing === p.id}
                          onClick={() => setBrowsing(browsing === p.id ? null : p.id)}
                          className={`flex min-h-11 cursor-pointer items-center rounded-full border-2 border-ink px-4 text-sm font-extrabold ${browsing === p.id ? "bg-lime" : ""}`}
                        >
                          {browsing === p.id ? "hide answers" : "browse with answers"}
                        </button>
                      )}
                    </>
                  )}
                </span>
                {browsing === p.id && <PaperAnswers id={p.id} />}
              </div>
            ))}
          </div>

          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
            <div className="flex rotate-1 flex-col gap-2.5 rounded-[30px] border-[3px] border-ink bg-pink p-[22px]">
              <span className="text-xs font-extrabold tracking-[0.14em]">MOST REPEATED IN {exam.toUpperCase()}</span>
              {data?.repeated.length ? (
                data.repeated.slice(0, 4).map((r, i) => (
                  <div key={`${r.name}-${i}`} className="flex items-center gap-2.5 rounded-[14px] border-2 border-ink bg-white px-3 py-[9px]">
                    <span className="w-[22px] font-display text-lg font-extrabold">{i + 1}</span>
                    <span className="flex-1 text-sm font-bold">{r.name}</span>
                    <span className="text-xs font-extrabold">{plural(r.n, "question")}</span>
                  </div>
                ))
              ) : (
                <div className="rounded-[14px] border-2 border-ink bg-white px-3 py-[9px] text-sm font-bold">
                  {data ? "Fills in once this exam's papers are in the library." : "…"}
                </div>
              )}
              <span className="text-xs font-bold">
                {data?.questions ? `Counted across ${plural(data.questions, "past question")} from ${exam}.` : "Counted from every past question in the library."}
              </span>
            </div>
            {!covered && (
              <div className="relative flex flex-col gap-2 rounded-[30px] bg-ink p-[22px] text-white">
                <span className="absolute -top-3.5 right-[18px] rotate-6 rounded-full border-[3px] border-ink bg-lime px-3 py-0.5 font-display text-[15px] font-extrabold text-ink">PRO</span>
                <span className="font-serif text-[30px] leading-none italic">every paper, unlocked</span>
                <span className="text-sm leading-normal text-zinc-300">Free gets the sample papers. Pro opens the whole library, and an exam pack opens that exam&apos;s papers.</span>
                <Link href="/pricing" className="mt-1 flex min-h-11 items-center self-start rounded-full border-2 border-white px-4 text-sm font-extrabold">see pricing</Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="page-wrap pt-[30px] pb-[90px]">
        <h2 className="mb-[26px] font-display text-[clamp(44px,5.5vw,80px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
          or go <span className="font-serif font-normal tracking-[-0.01em] italic">topic by topic</span>
        </h2>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
          {tiles.map((t, i) => (
            <Link
              key={t.key}
              href={practiceHref(t.name, t.set)}
              className="flex min-h-40 flex-col gap-2 rounded-[26px] border-[3px] border-ink p-5 shadow-[4px_4px_0_#0B0B0F] transition-transform duration-200 hover:-translate-y-[3px] hover:-rotate-[1.5deg] motion-reduce:hover:transform-none"
              style={{ background: TOPIC_COLORS[i % TOPIC_COLORS.length] }}
            >
              <span className="text-xs font-extrabold tracking-[0.1em]">{t.subject.toUpperCase()}</span>
              <span className="mt-auto font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em]">{t.name}</span>
              <span className="text-sm font-bold">{t.n ? `${plural(t.n, "past question")} · practise` : "practise this topic"}</span>
            </Link>
          ))}
        </div>
      </section>

      <SiteFooter extra="Papers reproduced for practice" />
    </div>
  );
}
