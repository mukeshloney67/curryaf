"use client";

import Link from "next/link";
import { useState } from "react";
import { Accent, chip, FIELD, Icon, Kicker, LABEL, Lede, MAIN, Title } from "@/components/admin";
import { toast } from "@/components/toast";
import { IMPORT_CARDS, IMPORT_FILE, IMPORT_FLAGS, UNREAD } from "@/data/admin";
import { useAdmin, type Decision } from "@/lib/admin";

type Show = "all" | "flagged" | "done";

const ROW = "flex flex-wrap items-center gap-x-[18px] gap-y-2.5 rounded-[20px] border-[2.5px] border-ink px-[18px] py-3.5";
const KINDS = ["JKSSB past paper", "Another mock or book", "My own notes"];
const KEYS = ["Inside the same PDF", "Separate file, I'll add it", "No key, let the AI suggest"];
const FILE_ICON = <Icon name="file" size={28} stroke={2} />;
const BLANK_ABOUT = { kind: KINDS[0], exam: "", year: "", key: KEYS[0] };

const isPdf = (f: File) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");

export default function ImportView() {
  const { imported, decide, approveClean, bulk, checked, flaggedLeft, uploads, setUploads, addLog } = useAdmin();
  const [show, setShow] = useState<Show>("all");
  const [about, setAbout] = useState(BLANK_ABOUT);
  const [over, setOver] = useState(false);

  const decidedCount = IMPORT_CARDS.filter((c) => imported[c.n]).length;
  const cards = IMPORT_CARDS.filter((c) => show === "all" || (show === "flagged" ? c.kind !== "clean" : !!imported[c.n]));
  const filters: [Show, string][] = [["all", "all on this page"], ["flagged", `flagged · ${IMPORT_FILE.flagged}`], ["done", `decided · ${decidedCount}`]];

  function take(files: FileList | null) {
    if (!files?.length) return;
    const pdfs = [...files].filter(isPdf);
    if (!pdfs.length) return toast("that isn't a PDF.");
    const added = pdfs.map((f, i) => ({ ...about, id: Date.now() + i, name: f.name }));
    setUploads((list) => [...added, ...list]);
    addLog(`You added “${pdfs[0].name}”${pdfs.length > 1 ? ` and ${pdfs.length - 1} more` : ""} to the import list.`, "#B9A6FF");
    toast("added to your imports. reading PDFs isn't connected yet, so it will wait there.");
    setAbout(BLANK_ABOUT);
  }

  function setVerdict(n: number, to: Decision) {
    const card = IMPORT_CARDS.find((c) => c.n === n)!;
    decide(card, imported[n] === to ? undefined : to);
  }

  return (
    <main className={`${MAIN} gap-7`}>
      <header className="flex flex-col gap-2.5">
        <Kicker>ADMIN · PDF IMPORT</Kicker>
        <Title>paper in, <Accent>questions</Accent> out</Title>
        <Lede>Drop a whole mock test. The AI reads every page, pulls out each question with its options and answer, and tags the topic. Nothing reaches students until you approve it.</Lede>
      </header>

      <section aria-label="Upload" className="flex flex-wrap items-stretch gap-[18px]">
        <label
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
          onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
          className={`flex min-h-[230px] flex-[3_1_380px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[28px] border-[3px] border-dashed border-ink p-6 text-center focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-electric hover:bg-[#f7ffd6] ${over ? "bg-[#f7ffd6]" : "bg-white"}`}
        >
          <span className="flex size-16 -rotate-6 items-center justify-center rounded-full border-[2.5px] border-ink bg-lime"><Icon name="upload" size={30} /></span>
          <span className="font-display text-[26px] font-extrabold tracking-[-0.03em]">drop a mock test PDF here</span>
          <span className="max-w-[420px] text-sm leading-[1.45] font-semibold text-zinc-700">or click to choose one. Typed PDFs and clear scans both work. A 100-question paper takes about two minutes.</span>
          <input type="file" accept="application/pdf,.pdf" multiple className="sr-only" onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
        </label>
        <div className="flex flex-[2_1_300px] flex-col gap-3.5 rounded-[28px] border-[2.5px] border-ink bg-white p-5">
          <span className="text-xs font-extrabold tracking-[0.12em]">ABOUT THIS PDF</span>
          <label className={LABEL}>
            IT IS A
            <select value={about.kind} onChange={(e) => setAbout({ ...about, kind: e.target.value })} className={FIELD}>
              {KINDS.map((k) => <option key={k}>{k}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-2.5">
            <label className={`${LABEL} flex-[2_1_150px]`}>
              EXAM
              <input type="text" value={about.exam} onChange={(e) => setAbout({ ...about, exam: e.target.value })} placeholder="e.g. Naib Tehsildar" className={FIELD} />
            </label>
            <label className={`${LABEL} flex-[1_1_90px]`}>
              YEAR
              <input type="text" inputMode="numeric" maxLength={4} value={about.year} onChange={(e) => setAbout({ ...about, year: e.target.value.replace(/\D/g, "") })} placeholder="2023" className={FIELD} />
            </label>
          </div>
          <label className={LABEL}>
            ANSWER KEY
            <select value={about.key} onChange={(e) => setAbout({ ...about, key: e.target.value })} className={FIELD}>
              {KEYS.map((k) => <option key={k}>{k}</option>)}
            </select>
          </label>
          <span className="text-[13px] font-semibold text-zinc-600">Fill this in before you drop the file.</span>
        </div>
      </section>

      <section aria-labelledby="ad-imports" className="flex flex-col gap-3">
        <h2 id="ad-imports" className="font-display text-[28px] font-extrabold tracking-[-0.04em]">your imports</h2>
        <ul className="flex flex-col gap-2.5">
          {uploads.map((u) => (
            <li key={u.id} className={`${ROW} bg-white`}>
              {FILE_ICON}
              <span className="flex min-w-0 flex-[1_1_260px] flex-col gap-0.5">
                <span className="text-base font-extrabold break-all">{u.name}</span>
                <span className="text-sm font-bold text-zinc-700">{[u.kind, u.exam, u.year].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="rounded-full border-2 border-ink bg-cream px-3 py-[3px] text-[13px] font-extrabold">waiting · reading not connected yet</span>
              <button type="button" aria-label={`Remove ${u.name}`} onClick={() => setUploads((list) => list.filter((x) => x.id !== u.id))} className="min-h-11 cursor-pointer px-2 text-sm font-extrabold underline">Remove</button>
            </li>
          ))}
          <li className={`${ROW} bg-lime shadow-[4px_4px_0_#0B0B0F]`}>
            {FILE_ICON}
            <span className="flex flex-[1_1_260px] flex-col gap-0.5">
              <span className="text-base font-extrabold">{IMPORT_FILE.name}</span>
              <span className="text-sm font-bold">{IMPORT_FILE.pages} pages · {IMPORT_FILE.found} questions found · {flaggedLeft} flagged</span>
            </span>
            <span className="rounded-full bg-ink px-3 py-1 text-[13px] font-extrabold text-lime">{flaggedLeft ? "ready for you · reviewing below" : "flagged ones all decided"}</span>
          </li>
          <li className={`${ROW} bg-white`}>
            {FILE_ICON}
            <span className="flex flex-[1_1_260px] flex-col gap-1.5">
              <span className="text-base font-extrabold">Patwari practice set 3.pdf</span>
              <span role="img" aria-label="Reading page 9 of 16" className="block h-3 max-w-[360px] overflow-hidden rounded-full border-2 border-ink bg-cream">
                <span className="anim-stripes block h-full" style={{ width: "56%" }} />
              </span>
            </span>
            <span className="text-sm font-extrabold">reading page 9 of 16</span>
          </li>
          <li className={`${ROW} bg-white`}>
            {FILE_ICON}
            <span className="flex flex-[1_1_260px] flex-col gap-0.5">
              <span className="text-base font-extrabold">JKSSB Junior Assistant 2022.pdf</span>
              <span className="text-sm font-bold text-zinc-700">yesterday · 42 added, 3 rejected</span>
            </span>
            <span className="rounded-full border-2 border-ink bg-cream px-3 py-[3px] text-[13px] font-extrabold">done</span>
          </li>
        </ul>
      </section>

      <section aria-labelledby="ad-review" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3.5">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h2 id="ad-review" className="font-display text-[clamp(36px,4vw,52px)] leading-[0.95] font-extrabold tracking-[-0.05em]">check the <Accent>pull</Accent></h2>
            <span className="text-[15px] font-bold text-zinc-700" aria-live="polite">{IMPORT_FILE.name} · {checked} of {IMPORT_FILE.found} checked</span>
          </div>
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {filters.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)} className={chip(show === id)}>{label}</button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-start gap-[22px]">
          <figure className="top-6 flex flex-[2_1_300px] flex-col gap-2.5 min-[1180px]:sticky">
            <div role="img" aria-label="Page 7 of the PDF, with questions 31 to 35 shown" className="flex aspect-[0.72] flex-col gap-2.5 overflow-hidden rounded-[10px] border-[2.5px] border-ink bg-white px-6 py-7 shadow-hard-lg">
              <span className="block h-2.5 w-[55%] shrink-0 rounded bg-zinc-300" />
              <span className="mb-2 block h-2 w-[30%] shrink-0 rounded bg-zinc-200" />
              {IMPORT_CARDS.map((c) => (
                <span key={c.n} className={`flex flex-col gap-[5px] rounded-md border-2 p-2 ${c.kind === "clean" ? "border-transparent" : "border-orange bg-[#fff1e9]"}`}>
                  <span className="block h-2 w-[92%] rounded bg-zinc-400" />
                  <span className="block h-2 w-[70%] rounded bg-zinc-400" />
                  <span className="flex gap-2">
                    {[0, 1, 2].map((i) => <span key={i} className="block h-[7px] w-1/5 rounded bg-zinc-300" />)}
                  </span>
                </span>
              ))}
            </div>
            <figcaption className="flex items-center justify-between gap-2.5 text-sm font-extrabold">
              <span>Page {IMPORT_FILE.page} of {IMPORT_FILE.pages} · Q31–Q35</span>
              <span className="flex gap-1.5">
                {(["left", "right"] as const).map((dir) => (
                  <button key={dir} type="button" aria-label={dir === "left" ? "Previous page" : "Next page"} onClick={() => toast(`this preview only carries page ${IMPORT_FILE.page}.`)} className="flex size-11 cursor-pointer items-center justify-center rounded-full border-[2.5px] border-ink bg-white">
                    <Icon name={dir} size={16} stroke={2.6} />
                  </button>
                ))}
              </span>
            </figcaption>
          </figure>

          <div className="flex min-w-0 flex-[3_1_440px] flex-col gap-3">
            {cards.map((c) => {
              const ok = imported[c.n] === "ok";
              const no = imported[c.n] === "no";
              const [flag, bg] = IMPORT_FLAGS[c.kind];
              return (
                <article key={c.n} className={`flex flex-col gap-3 rounded-[22px] border-[2.5px] border-ink bg-white px-[18px] py-4 ${no ? "opacity-55" : ""} ${ok ? "shadow-[5px_5px_0_#D4FF3F]" : ""}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl font-extrabold">Q{c.n}</span>
                    <span className="rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold tracking-[0.06em]" style={{ background: bg }}>{flag}</span>
                    <span className="text-[13px] font-bold text-zinc-600">auto-tagged: {c.subject} › {c.topic}</span>
                  </div>
                  <h3 className="font-display text-xl leading-tight font-extrabold tracking-[-0.02em]">{c.q}</h3>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-2">
                    {c.opts.map((o, i) => (
                      <span key={o} className={`flex min-h-10 items-center gap-2 rounded-xl border-2 border-ink px-3 py-1.5 text-[15px] font-bold ${c.suggested && i === c.correct ? "border-dashed" : ""} ${i === c.correct ? "bg-lime" : "bg-white"} ${o === UNREAD ? "text-zinc-600 italic" : ""}`}>
                        <span className="font-display font-extrabold">{"ABCD"[i]}</span>
                        {o}
                        {i === c.correct && <span className="sr-only">({c.suggested ? "suggested answer" : "right answer"})</span>}
                      </span>
                    ))}
                  </div>
                  {c.note && <p className="rounded-[14px] border-2 border-ink bg-[#fff1e9] px-3 py-2.5 text-sm leading-[1.45] font-semibold">{c.note}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" aria-pressed={ok} onClick={() => setVerdict(c.n, "ok")} className={`min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-sm font-extrabold ${ok ? "bg-lime shadow-[3px_3px_0_#0B0B0F]" : "bg-white"}`}>{ok ? "Approved" : "Approve"}</button>
                    <Link href={`/admin/questions/new?import=${c.n}`} aria-label={`Edit question ${c.n}`} className="flex min-h-11 items-center rounded-full border-[2.5px] border-ink bg-white px-4 text-sm font-extrabold">Edit</Link>
                    <button type="button" aria-pressed={no} onClick={() => setVerdict(c.n, "no")} className={`min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-sm font-extrabold ${no ? "bg-ink text-white" : ""}`}>{no ? "Rejected" : "Reject"}</button>
                  </div>
                </article>
              );
            })}
            {cards.length === 0 && <p className="rounded-[20px] border-[2.5px] border-dashed border-ink bg-white p-[22px] text-center font-bold">Nothing here with this filter.</p>}
          </div>
        </div>

        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-ink px-[18px] py-3.5 text-white shadow-[6px_6px_0_#FF6A2B]">
          <span className="flex flex-col gap-0.5">
            <span className="text-base font-extrabold">{bulk ? `${IMPORT_FILE.clean} clean questions approved` : `${IMPORT_FILE.clean} questions came out clean`}</span>
            <span className="text-sm font-semibold text-zinc-300">
              {!flaggedLeft ? "Every flagged one is decided too." : bulk ? `Now deal with the ${flaggedLeft} flagged ones.` : `Approve them in one go, then deal with the ${flaggedLeft} flagged ones.`}
            </span>
          </span>
          <button
            type="button"
            disabled={bulk}
            onClick={() => { approveClean(); toast("clean ones are in the bank.", { label: "See the bank", href: "/admin/questions" }); }}
            className="min-h-[52px] cursor-pointer rounded-full border-[2.5px] border-lime bg-lime px-6 text-[15px] font-extrabold text-ink disabled:cursor-default disabled:opacity-60"
          >
            {bulk ? "All clean ones approved" : `Approve all ${IMPORT_FILE.clean} clean`}
          </button>
        </div>
      </section>
    </main>
  );
}
