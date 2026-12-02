"use client";

import Link from "next/link";
import { useState } from "react";
import { Breadcrumb, SiteFooter, SiteNav } from "@/components/site";
import { ArrowCircle, Chinu } from "@/components/ui";
import type { Area, NoteBody } from "@/data/notes-index";
import { practiceHref } from "@/lib/query";
import { useLearned } from "@/lib/user";

type Link = { title: string; href: string };

export type NotesProps = {
  area: Area;
  areaLabel: string;
  areaBase: string;
  topic: { id: string; name: string; color: string };
  title: string;
  href: string;
  body: NoteBody;
  chapters: Link[];
  prev: Link | null;
  next: Link | null;
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const words = (b: NoteBody) =>
  [b.intro, ...b.sections.map((s) => s[1]), b.trap, b.cheat, ...b.table.rows.flat()].join(" ").split(/\s+/).length;
/** "the passes." → "passes" */
const shortName = (headline: string) => headline.replace(/^the /, "").replace(/\.$/, "");

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mt-2.5 scroll-mt-6 font-display text-[clamp(30px,3vw,40px)] leading-none font-extrabold tracking-[-0.04em]">
      {children}
    </h2>
  );
}

/** One topic note, laid out like the Passes design: cheat table, sections, exam trap, cheat code and a quick check. */
export default function NotesView({ area, areaLabel, areaBase, topic, title, href, body, chapters, prev, next }: NotesProps) {
  const [pick, setPick] = useState<number | null>(null);
  const { isLearned, setLearned } = useLearned();
  const learned = isLearned(href);
  const mins = body.mins ?? Math.min(8, Math.max(3, Math.round(words(body) / 60)));
  const [before, after] = [body.sections.slice(0, 2), body.sections.slice(2)];
  const toc = ["The cheat table", ...before.map((s) => s[0]), "Exam trap", ...after.map((s) => s[0]), "Quick check"];
  const { check } = body;

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav active={areaLabel} />

      <header className="border-b-[3px] border-ink" style={{ background: topic.color }}>
        <div className="page-wrap flex flex-wrap items-end justify-between gap-[30px] pt-[34px] pb-[46px]">
          <div className="flex min-w-0 flex-[1_1_620px] flex-col gap-3">
            <Breadcrumb items={[{ label: areaLabel, href: areaBase }, { label: topic.name, href: `${areaBase}?topic=${topic.id}#topic-detail` }, { label: title.split(/[:(]/)[0].trim() }]} />
            <h1 className="flex flex-col">
              <span className="font-display text-[clamp(64px,11vw,170px)] leading-[0.8] font-extrabold tracking-[-0.07em] break-words">{body.headline}</span>
              <span className="mt-2.5 font-serif text-[clamp(28px,3.6vw,54px)] leading-[1.05] font-normal italic">{body.dek}</span>
            </h1>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <span className="rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-extrabold text-lime">{mins} min read</span>
              <span className="rounded-full border-2 border-ink bg-white px-3.5 py-1 text-[13px] font-extrabold">{body.badge ?? "cheat table + quick check"}</span>
              <span className="rounded-full border-2 border-ink bg-white px-3.5 py-1 text-[13px] font-extrabold">+20 aura when you finish</span>
            </div>
          </div>
          <Chinu width={100} className="anim-wiggle" />
        </div>
      </header>

      <div className="page-wrap flex flex-wrap items-start gap-10 pt-11 pb-20">
        <aside className="flex min-w-0 max-w-full flex-[1_1_240px] flex-col gap-3.5">
          <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-600">{topic.name.toUpperCase()}</span>
          <nav aria-label="Chapters" className="flex flex-col gap-1.5">
            {chapters.map((c) => {
              const current = c.href === href;
              const done = isLearned(c.href);
              return (
                <Link
                  key={c.href}
                  href={c.href}
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-[46px] items-center justify-between gap-2 rounded-[14px] px-3.5 py-2 text-[15px] font-bold ${
                    current ? "bg-ink text-lime" : done ? "border-2 border-ink bg-white" : "border-2 border-dashed border-zinc-400 text-zinc-700 hover:border-ink"
                  }`}
                >
                  {c.title}
                  <span className="shrink-0 text-xs font-extrabold">
                    {current ? "reading" : done ? "✓" : ""}
                    {done && !current && <span className="sr-only"> learned</span>}
                  </span>
                </Link>
              );
            })}
          </nav>
          <div className="flex flex-col gap-2 rounded-[22px] border-[2.5px] border-ink bg-white p-4">
            <span className="text-xs font-extrabold tracking-[0.12em]">ON THIS PAGE</span>
            {toc.map((t) => (
              <a key={t} href={`#${slug(t)}`} className="text-sm font-bold underline underline-offset-[3px]">{t}</a>
            ))}
          </div>
        </aside>

        <article className="flex min-w-0 max-w-[780px] flex-[999_1_620px] flex-col gap-[26px] text-lg leading-[1.7]">
          <p>{body.intro}</p>

          <div id={slug(toc[0])} className="scroll-mt-6 overflow-x-auto rounded-[26px] border-[3px] border-ink bg-white shadow-hard">
            <table className="w-full min-w-[560px] border-collapse text-[15px] leading-normal">
              <thead className="bg-ink text-white">
                <tr>
                  {body.table.cols.map((h) => (
                    <th key={h} scope="col" className="px-3.5 py-3 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.table.rows.map(([a, b, c], i) => (
                  <tr key={`${a}-${i}`} className="[&>*]:border-b-[1.5px] [&>*]:border-[#E4E0D5] [&>*]:px-3.5 [&>*]:py-3 [&>*]:text-left [&>*]:align-top">
                    <th scope="row" className="font-display text-lg font-extrabold">{a}</th>
                    <td>{b}</td>
                    <td>{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {before.map(([h, p]) => (
            <section key={h} className="flex flex-col gap-[26px]">
              <H2 id={slug(h)}>{h}</H2>
              <p>{p}</p>
            </section>
          ))}

          <div id="exam-trap" className="flex scroll-mt-6 -rotate-[0.6deg] flex-wrap items-start gap-3.5 rounded-[26px] border-[3px] border-ink bg-pink px-6 py-[22px]">
            <span className="shrink-0 rounded-full bg-ink px-3 py-1 text-xs font-extrabold tracking-[0.1em] text-pink">EXAM TRAP</span>
            <p className="min-w-0 flex-[1_1_300px] text-[17px] leading-relaxed font-semibold">{body.trap}</p>
          </div>

          {after.map(([h, p]) => (
            <section key={h} className="flex flex-col gap-[26px]">
              <H2 id={slug(h)}>{h}</H2>
              <p>{p}</p>
            </section>
          ))}

          <div className="flex flex-col gap-2 rounded-[26px] bg-ink px-6 py-[22px] text-white">
            <span className="text-xs font-extrabold tracking-[0.14em] text-lime">CHINU&apos;S CHEAT CODE</span>
            <p className="font-serif text-[clamp(24px,2.6vw,30px)] leading-[1.15] italic">{body.cheat}</p>
          </div>

          <div id="quick-check" className="flex scroll-mt-6 flex-col gap-3.5 rounded-[28px] border-[3px] border-ink bg-white p-6 shadow-hard">
            <span className="text-xs font-extrabold tracking-[0.14em]">QUICK CHECK</span>
            <h3 className="font-display text-[26px] leading-[1.1] font-extrabold tracking-[-0.03em]">{check.q}</h3>
            <div className="flex flex-wrap gap-2.5">
              {check.opts.map((o, i) => {
                const right = pick !== null && i === check.answer;
                const wrong = pick === i && i !== check.answer;
                return (
                  <button
                    key={o}
                    type="button"
                    disabled={pick !== null}
                    onClick={() => setPick(i)}
                    className={`min-h-12 cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-[15px] font-extrabold disabled:cursor-default ${right ? "bg-lime shadow-hard-sm" : wrong ? "bg-pink line-through" : "bg-white"}`}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
            {pick !== null && (
              <div className="flex flex-wrap items-center gap-3" aria-live="polite">
                <p className="min-w-0 flex-[1_1_300px] text-base">
                  <strong>{pick === check.answer ? "ate." : "close one."}</strong> {check.why}
                </p>
                <button type="button" onClick={() => setPick(null)} className="min-h-11 cursor-pointer rounded-full border-2 border-ink px-4 text-sm font-extrabold">try again</button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3.5 border-t-[3px] border-ink pt-[22px]">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                aria-pressed={learned}
                onClick={() => setLearned(href, !learned)}
                className={`min-h-14 cursor-pointer rounded-full border-[3px] border-ink px-[22px] font-display text-lg font-extrabold ${learned ? "bg-lime" : "bg-white shadow-[4px_4px_0_#0B0B0F]"}`}
              >
                {learned ? "learned ✓" : "mark as learned"}
              </button>
              {learned && <span className="anim-pop rounded-2xl border-[3px] border-ink bg-lime px-3.5 py-1.5 font-display text-lg font-extrabold shadow-hard-sm">+20 aura. lore unlocked.</span>}
            </div>
            <Link href={practiceHref(body.practice ?? title, area === "static" ? "static" : undefined)} className="flex min-h-[58px] items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-[22px] font-display text-[19px] font-extrabold text-lime">
              practise {shortName(body.headline)} · 10 Qs <ArrowCircle size={42} bg="#D4FF3F" color="#0B0B0F" />
            </Link>
          </div>
          <nav aria-label="More notes in this topic" className="flex flex-wrap justify-between gap-3 text-[15px] font-extrabold">
            {prev ? <Link href={prev.href} className="underline underline-offset-[3px]">← {prev.title}</Link> : <Link href={`${areaBase}?topic=${topic.id}#topic-detail`} className="underline underline-offset-[3px]">← all of {topic.name}</Link>}
            {next ? <Link href={next.href} className="underline underline-offset-[3px]">{next.title} →</Link> : <Link href={`${areaBase}?topic=${topic.id}#topic-detail`} className="underline underline-offset-[3px]">back to {topic.name} →</Link>}
          </nav>
        </article>
      </div>

      <SiteFooter />
    </div>
  );
}
