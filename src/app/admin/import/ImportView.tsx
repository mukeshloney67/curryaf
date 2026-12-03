"use client";

import Link from "next/link";
import { useState } from "react";
import { Accent, chip, FIELD, Icon, Kicker, LABEL, Lede, MAIN, Title } from "@/components/admin";
import { toast } from "@/components/toast";
import { ago, UNREAD } from "@/lib/admin";
import { api, errorText, refreshAll, useApi } from "@/lib/api";
import { setQuery, WithQuery } from "@/lib/query";
import type { ImportCard, ImportDetail, ImportSummary, NewImport } from "@/lib/types";

type Show = "all" | "flagged" | "done";
type Decision = "ok" | "no";

const ROW = "flex flex-wrap items-center gap-x-[18px] gap-y-2.5 rounded-[20px] border-[2.5px] border-ink px-[18px] py-3.5";
/** What the admin sees, and what the server calls it. */
const KINDS = [["JKSSB past paper", "Past paper"], ["My own practice set", "Practice set"], ["Another mock or book", "Book chapter"]] as const;
const KEYS = [["Inside the same PDF", "inside"], ["Separate file", "separate"], ["No key, let the AI suggest", "none"]] as const;
const FLAGS: Record<ImportCard["kind"], [string, string]> = {
  nokey: ["NO ANSWER IN KEY", "#FF6A2B"], dup: ["ALREADY IN BANK", "#FFB443"], cut: ["SCAN PROBLEM", "#FF6A2B"], clean: ["CLEAN", "#D4FF3F"],
};
const FILE_ICON = <Icon name="file" size={28} stroke={2} />;
const MAX_MB = 40;
const BLANK_ABOUT = { kind: "Past paper" as (typeof KINDS)[number][1], exam: "", year: "", key: "inside" as (typeof KEYS)[number][1] };

const isPdf = (f: File) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");

async function put(target: NewImport["upload"]["paper"], file: File) {
  const res = await fetch(target.url, { method: target.method, headers: target.headers, body: file });
  if (!res.ok) throw new Error(res.status === 413 ? `That file is over ${MAX_MB} MB.` : "The upload didn't go through. Try again.");
}

export default function ImportView() {
  return <WithQuery>{(query) => <Imports picked={query.get("id")} />}</WithQuery>;
}

function Imports({ picked }: { picked: string | null }) {
  const [show, setShow] = useState<Show>("all");
  const [about, setAbout] = useState(BLANK_ABOUT);
  const [keyFile, setKeyFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const list = useApi<{ imports: ImportSummary[] }>("/api/admin/imports", {
    refreshInterval: (d) => (d?.imports.some((i) => i.status === "reading") ? 4000 : 0),
  });
  const rows = list.data?.imports ?? [];
  // The import being reviewed: the one in the address, else the newest that has something to check.
  const openId = picked ?? rows.find((r) => r.status === "ready" && r.decided < r.found)?.id ?? rows.find((r) => r.status === "ready")?.id ?? null;
  const detail = useApi<ImportDetail>(openId ? `/api/admin/imports/${openId}` : null, {
    refreshInterval: (d) => (d?.status === "reading" ? 4000 : 0),
  });
  const imp = detail.data;
  const cards = imp?.cards ?? [];
  const decidedCount = cards.filter((c) => c.decision).length;
  const shown = cards.filter((c) => show === "all" || (show === "flagged" ? c.kind !== "clean" : !!c.decision));
  const filters: [Show, string][] = [["all", "all"], ["flagged", `flagged · ${imp?.flagged ?? 0}`], ["done", `decided · ${decidedCount}`]];
  const cleanLeft = cards.filter((c) => c.kind === "clean" && !c.decision).length;
  const pageOf = shown.find((c) => c.page)?.page ?? 1;

  async function refresh() {
    await Promise.all([list.mutate(), detail.mutate()]);
    void refreshAll("/api/admin/overview");
  }

  async function take(files: FileList | null) {
    if (!files?.length) return;
    const pdfs = [...files].filter(isPdf);
    if (!pdfs.length) return toast("that isn't a PDF.");
    const tooBig = pdfs.find((f) => f.size > MAX_MB * 1024 * 1024);
    if (tooBig) return toast(`“${tooBig.name}” is over ${MAX_MB} MB. Split it into parts first.`);
    const exam = about.exam.trim() || (about.kind === "Past paper" ? "" : "Any");
    if (!exam) return toast("say which exam this paper is for first.");
    const year = about.year || (about.kind === "Past paper" ? "" : String(new Date().getFullYear()));
    if (!/^(19|20)\d{2}$/.test(year)) return toast("add the year the paper was set.");
    if (about.key === "separate" && !keyFile) return toast("choose the answer key file first.");

    for (const f of pdfs) {
      setSending(f.name);
      try {
        const made = await api<NewImport>("/api/admin/imports", { body: { name: f.name, kind: about.kind, exam, year, key: about.key } });
        await put(made.upload.paper, f);
        if (made.upload.key && keyFile) await put(made.upload.key, keyFile);
        await api(`/api/admin/imports/${made.id}/read`, { method: "POST" });
        setQuery("id", made.id);
      } catch (e) {
        toast(`${f.name}: ${errorText(e)}`);
      }
    }
    setSending(null);
    setAbout(BLANK_ABOUT);
    setKeyFile(null);
    toast("uploaded. the AI is reading it now; this page updates by itself.");
    await refresh();
  }

  async function run(work: () => Promise<unknown>, done?: string, link?: { label: string; href: string }) {
    setBusy(true);
    try {
      await work();
      if (done) toast(done, link);
      await refresh();
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const setVerdict = (c: ImportCard, to: Decision) =>
    run(() => api(`/api/admin/imports/${openId}/cards/${c.n}`, { method: "PUT", body: { decision: c.decision === to ? null : to } }));

  const reread = (id: string) => run(() => api(`/api/admin/imports/${id}/read`, { method: "POST" }), "reading it again.");

  function remove(r: ImportSummary) {
    if (!confirm(`Delete “${r.name}”? Questions you already approved stay in the bank.`)) return;
    void run(async () => {
      await api(`/api/admin/imports/${r.id}`, { method: "DELETE" });
      if (openId === r.id) setQuery("id", null);
    }, "import deleted.");
  }

  function makePaper() {
    if (!imp) return;
    const minutes = Number(prompt("How many minutes should the paper run?", "120"));
    if (!minutes) return;
    void run(async () => {
      const r = await api<{ mockId: string }>(`/api/admin/imports/${imp.id}/paper`, { body: { minutes, pro: false } });
      return r;
    }, "past paper made. it's live in the PYQ library.", { label: "See mocks", href: "/admin/mocks" });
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
          onDrop={(e) => { e.preventDefault(); setOver(false); if (!sending) void take(e.dataTransfer.files); }}
          className={`flex min-h-[230px] flex-[3_1_380px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[28px] border-[3px] border-dashed border-ink p-6 text-center focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-electric hover:bg-[#f7ffd6] ${over ? "bg-[#f7ffd6]" : "bg-white"}`}
        >
          <span className="flex size-16 -rotate-6 items-center justify-center rounded-full border-[2.5px] border-ink bg-lime"><Icon name="upload" size={30} /></span>
          <span className="font-display text-[26px] font-extrabold tracking-[-0.03em]">{sending ? `uploading ${sending}…` : "drop a mock test PDF here"}</span>
          <span className="max-w-[420px] text-sm leading-[1.45] font-semibold text-zinc-700">or click to choose one. Typed PDFs and clear scans both work, up to {MAX_MB} MB. A 100-question paper takes a few minutes to read.</span>
          <input type="file" accept="application/pdf,.pdf" multiple disabled={!!sending} className="sr-only" onChange={(e) => { void take(e.target.files); e.target.value = ""; }} />
        </label>
        <div className="flex flex-[2_1_300px] flex-col gap-3.5 rounded-[28px] border-[2.5px] border-ink bg-white p-5">
          <span className="text-xs font-extrabold tracking-[0.12em]">ABOUT THIS PDF</span>
          <label className={LABEL}>
            IT IS A
            <select value={about.kind} onChange={(e) => setAbout({ ...about, kind: e.target.value as typeof about.kind })} className={FIELD}>
              {KINDS.map(([label, v]) => <option key={v} value={v}>{label}</option>)}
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
            <select value={about.key} onChange={(e) => setAbout({ ...about, key: e.target.value as typeof about.key })} className={FIELD}>
              {KEYS.map(([label, v]) => <option key={v} value={v}>{label}</option>)}
            </select>
          </label>
          {about.key === "separate" && (
            <label className={LABEL}>
              THE KEY FILE
              <input type="file" accept="application/pdf,.pdf" onChange={(e) => setKeyFile(e.target.files?.[0] ?? null)} className="text-sm font-semibold tracking-normal" />
            </label>
          )}
          {about.kind === "Book chapter" && (
            <span className="rounded-[14px] border-2 border-ink bg-[#fff1e9] px-3 py-2 text-[13px] leading-[1.45] font-semibold">Questions from someone else&apos;s book are kept as drafts: the AI learns from them, students never see them word for word.</span>
          )}
          <span className="text-[13px] font-semibold text-zinc-600">Fill this in before you drop the file.</span>
        </div>
      </section>

      <section aria-labelledby="ad-imports" className="flex flex-col gap-3">
        <h2 id="ad-imports" className="font-display text-[28px] font-extrabold tracking-[-0.04em]">your imports</h2>
        <ul className="flex flex-col gap-2.5">
          {list.data && rows.length === 0 && <li className={`${ROW} border-dashed bg-white text-[15px] font-bold`}>No imports yet. Drop a paper above to start.</li>}
          {rows.map((r) => {
            const open = r.id === openId;
            const left = r.found - r.decided;
            return (
              <li key={r.id} className={`${ROW} ${open ? "bg-lime shadow-[4px_4px_0_#0B0B0F]" : "bg-white"}`}>
                {FILE_ICON}
                <span className="flex min-w-0 flex-[1_1_260px] flex-col gap-1">
                  <button type="button" onClick={() => setQuery("id", r.id)} className="cursor-pointer text-left text-base font-extrabold break-all hover:underline">{r.name}</button>
                  {r.status === "reading" ? (
                    <span role="img" aria-label="Reading the paper" className="block h-3 max-w-[360px] overflow-hidden rounded-full border-2 border-ink bg-cream">
                      <span className="anim-stripes block h-full w-full" />
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-zinc-700">
                      {[r.kind, r.exam, r.year].join(" · ")} · {ago(r.created_at)}
                      {r.status === "ready" && ` · ${r.found} found, ${r.approved} added`}
                    </span>
                  )}
                  {r.status === "failed" && <span className="text-sm font-bold text-[#b3261e]">{r.error ?? "Reading failed."}</span>}
                </span>
                <span className={`rounded-full px-3 py-1 text-[13px] font-extrabold ${open ? "bg-ink text-lime" : "border-2 border-ink bg-cream"}`}>
                  {r.status === "reading" ? "reading…" : r.status === "failed" ? "couldn't read it" : r.status === "uploaded" ? "uploaded" : left > 0 ? `${left} to check` : "done"}
                </span>
                {(r.status === "failed" || r.status === "uploaded") && (
                  <button type="button" disabled={busy} onClick={() => reread(r.id)} className="min-h-11 cursor-pointer px-2 text-sm font-extrabold underline">Read it again</button>
                )}
                <button type="button" disabled={busy} aria-label={`Delete ${r.name}`} onClick={() => remove(r)} className="min-h-11 cursor-pointer px-2 text-sm font-extrabold underline">Delete</button>
              </li>
            );
          })}
        </ul>
      </section>

      {imp && imp.status === "ready" && (
      <section aria-labelledby="ad-review" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3.5">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h2 id="ad-review" className="font-display text-[clamp(36px,4vw,52px)] leading-[0.95] font-extrabold tracking-[-0.05em]">check the <Accent>pull</Accent></h2>
            <span className="text-[15px] font-bold text-zinc-700" aria-live="polite">{imp.name} · {imp.checked} of {imp.found} checked</span>
          </div>
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {filters.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)} className={chip(show === id)}>{label}</button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-start gap-[22px]">
          <figure className="top-6 flex flex-[2_1_300px] flex-col gap-2.5 min-[1180px]:sticky">
            <iframe
              key={`${imp.id}-${pageOf}`}
              title={`${imp.name}, page ${pageOf}`}
              src={`/api/admin/imports/${imp.id}/file#page=${pageOf}`}
              className="aspect-[0.72] w-full rounded-[10px] border-[2.5px] border-ink bg-white shadow-hard-lg"
            />
            <figcaption className="flex flex-wrap items-center justify-between gap-2.5 text-sm font-extrabold">
              <span>{imp.pages ? `${imp.pages} pages` : "the paper"} · opens at the first card shown</span>
              <a href={`/api/admin/imports/${imp.id}/file`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 underline">Open in a new tab <Icon name="external" size={14} /></a>
            </figcaption>
          </figure>

          <div className="flex min-w-0 flex-[3_1_440px] flex-col gap-3">
            {shown.map((c) => {
              const ok = c.decision === "ok";
              const no = c.decision === "no";
              const [flag, bg] = FLAGS[c.kind];
              return (
                <article key={c.n} className={`flex flex-col gap-3 rounded-[22px] border-[2.5px] border-ink bg-white px-[18px] py-4 ${no ? "opacity-55" : ""} ${ok ? "shadow-[5px_5px_0_#D4FF3F]" : ""}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl font-extrabold">Q{c.n}</span>
                    <span className="rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold tracking-[0.06em]" style={{ background: bg }}>{flag}</span>
                    <span className="text-[13px] font-bold text-zinc-600">{c.page ? `page ${c.page} · ` : ""}auto-tagged: {c.subject} › {c.topic}</span>
                  </div>
                  <h3 className="font-display text-xl leading-tight font-extrabold tracking-[-0.02em]">{c.q}</h3>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-2">
                    {c.opts.map((o, i) => (
                      <span key={`${i}-${o}`} className={`flex min-h-10 items-center gap-2 rounded-xl border-2 border-ink px-3 py-1.5 text-[15px] font-bold ${c.suggested && i === c.correct ? "border-dashed" : ""} ${i === c.correct ? "bg-lime" : "bg-white"} ${o === UNREAD ? "text-zinc-600 italic" : ""}`}>
                        <span className="font-display font-extrabold">{"ABCD"[i]}</span>
                        {o}
                        {i === c.correct && <span className="sr-only">({c.suggested ? "suggested answer" : "right answer"})</span>}
                      </span>
                    ))}
                  </div>
                  {c.note && <p className="rounded-[14px] border-2 border-ink bg-[#fff1e9] px-3 py-2.5 text-sm leading-[1.45] font-semibold">{c.note}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" disabled={busy} aria-pressed={ok} onClick={() => setVerdict(c, "ok")} className={`min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-sm font-extrabold ${ok ? "bg-lime shadow-[3px_3px_0_#0B0B0F]" : "bg-white"}`}>{ok ? "Approved" : "Approve"}</button>
                    <Link href={`/admin/questions/new?import=${imp.id}&n=${c.n}`} aria-label={`Edit question ${c.n}`} className="flex min-h-11 items-center rounded-full border-[2.5px] border-ink bg-white px-4 text-sm font-extrabold">Edit</Link>
                    <button type="button" disabled={busy} aria-pressed={no} onClick={() => setVerdict(c, "no")} className={`min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-[18px] text-sm font-extrabold ${no ? "bg-ink text-white" : ""}`}>{no ? "Rejected" : "Reject"}</button>
                  </div>
                </article>
              );
            })}
            {shown.length === 0 && <p className="rounded-[20px] border-[2.5px] border-dashed border-ink bg-white p-[22px] text-center font-bold">Nothing here with this filter.</p>}
          </div>
        </div>

        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-ink px-[18px] py-3.5 text-white shadow-[6px_6px_0_#FF6A2B]">
          <span className="flex flex-col gap-0.5">
            <span className="text-base font-extrabold">{cleanLeft ? `${cleanLeft} questions came out clean` : `${imp.clean} clean questions approved`}</span>
            <span className="text-sm font-semibold text-zinc-300">
              {!imp.flaggedLeft ? "Every flagged one is decided too." : cleanLeft ? `Approve them in one go, then deal with the ${imp.flaggedLeft} flagged ones.` : `Now deal with the ${imp.flaggedLeft} flagged ones.`}
            </span>
          </span>
          <span className="flex flex-wrap gap-2">
            {imp.kind === "Past paper" && !cleanLeft && !imp.flaggedLeft && (
              <button type="button" disabled={busy} onClick={makePaper} className="min-h-[52px] cursor-pointer rounded-full border-[2.5px] border-white px-6 text-[15px] font-extrabold">
                Make it a past-paper mock
              </button>
            )}
            <button
              type="button"
              disabled={busy || !cleanLeft}
              onClick={() => run(() => api(`/api/admin/imports/${imp.id}/approve-clean`, { method: "POST" }), "clean ones are in the bank.", { label: "See the bank", href: "/admin/questions" })}
              className="min-h-[52px] cursor-pointer rounded-full border-[2.5px] border-lime bg-lime px-6 text-[15px] font-extrabold text-ink disabled:cursor-default disabled:opacity-60"
            >
              {cleanLeft ? `Approve all ${cleanLeft} clean` : "All clean ones approved"}
            </button>
          </span>
        </div>
      </section>
      )}
      {imp && imp.status === "reading" && (
        <p className="rounded-[26px] border-[2.5px] border-dashed border-ink bg-white p-6 text-center font-serif text-[26px] italic" aria-live="polite">reading “{imp.name}”… the cards show up here when it&apos;s done.</p>
      )}
    </main>
  );
}
