import Link from "next/link";
import { SiteFooter, SiteNav } from "@/components/site";
import { LEGAL_DOCS, type LegalDoc } from "@/data/legal";

/** Shared layout for /privacy, /terms and /refunds. Tabs are real links so each page has its own address. */
export default function LegalView({ id }: { id: LegalDoc["id"] }) {
  const doc = LEGAL_DOCS.find((d) => d.id === id)!;

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav />

      <header className="border-b-[3px] border-ink bg-white">
        <div className="page-wrap flex flex-col gap-[22px] pt-10 pb-9">
          <h1 className="flex flex-wrap items-baseline gap-x-[18px]">
            <span className="font-display text-[clamp(80px,10vw,150px)] leading-[0.85] font-extrabold tracking-[-0.07em]">the fine print</span>
            <span className="font-serif text-[clamp(32px,3.6vw,54px)] font-normal italic">but readable.</span>
          </h1>
          <nav aria-label="Legal pages" className="flex flex-wrap gap-2">
            {LEGAL_DOCS.map((d) => {
              const on = d.id === id;
              return (
                <Link
                  key={d.id}
                  href={`/${d.id}`}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-[50px] items-center rounded-full border-[3px] border-ink px-[22px] font-display text-lg font-extrabold ${on ? "-rotate-2 shadow-[4px_4px_0_#0B0B0F]" : "bg-white"}`}
                  style={on ? { background: d.color } : undefined}
                >
                  {d.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="page-wrap flex flex-wrap items-start gap-9 pt-11 pb-20">
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-[28px] border-[3px] border-ink p-[22px] shadow-hard" style={{ background: doc.color }}>
            <span className="text-xs font-extrabold tracking-[0.14em]">TL;DR</span>
            {doc.tldr.map((l) => (
              <span key={l} className="flex items-start gap-2.5 text-base leading-[1.45] font-bold">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-[3px] shrink-0"><path d="M5 12l5 5 9-10" /></svg>
                {l}
              </span>
            ))}
          </div>
          <span className="text-[13px] font-bold text-zinc-600">Last updated: [date] · Questions: [grievance contact email]</span>
        </aside>

        <article className="flex min-w-0 max-w-[780px] flex-[999_1_600px] flex-col gap-[26px]">
          <h2 className="font-display text-5xl leading-none font-extrabold tracking-[-0.05em]">{doc.title}</h2>
          {doc.sections.map((s, i) => (
            <section key={s.h} className="flex flex-col gap-2 border-t-2 border-ink pt-[18px]">
              <h3 className="flex items-baseline gap-3">
                <span className="font-display text-[34px] font-extrabold tracking-[-0.04em] text-transparent [-webkit-text-stroke:1.5px_#0B0B0F]">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-display text-2xl font-extrabold tracking-[-0.02em]">{s.h}</span>
              </h3>
              <p className="text-[17px] leading-[1.7]">{s.p}</p>
            </section>
          ))}
          <p className="rounded-[20px] border-[2.5px] border-dashed border-ink bg-white px-[18px] py-4 text-sm leading-relaxed text-zinc-700">
            This is a layout with plain-language summaries. Before launch, have the full text written or reviewed by a lawyer, including what the Digital Personal Data Protection Act, 2023 and your payment provider require.
          </p>
        </article>
      </div>

      <SiteFooter />
    </div>
  );
}
