"use client";

import Link from "next/link";
import { useState } from "react";
import { Accent, chip, FIELD, Icon, Kicker, LABEL, Lede, MAIN, PILL, Title } from "@/components/admin";
import { toast } from "@/components/toast";
import { Check } from "@/components/ui";
import { answerText, SUBJECTS as SUBJECT_NAMES, topicPath, useDebounced, type Source, type Status, type SubjectName } from "@/lib/admin";
import { api, errorText, refreshAll, useApi } from "@/lib/api";
import type { QuestionPage } from "@/lib/types";

const PER_PAGE = 8;

const SOURCES: [Source | "all", string][] = [["all", "all"], ["pyq", "JKSSB PYQ"], ["pdf", "PDF upload"], ["typed", "typed in"], ["ai", "AI-made"]];
const STATUSES: ["all" | "live" | "draft" | "review", string][] = [["all", "all"], ["live", "live"], ["draft", "draft"], ["review", "needs review"]];
const SOURCE_TAG: Record<Source, [string, string]> = { pyq: ["PYQ", "#D4FF3F"], pdf: ["PDF upload", "#B9A6FF"], typed: ["typed in", "#FFFFFF"], ai: ["AI-made", "#FF8AD1"] };
const STATUS_TAG: Record<Status, [string, string]> = { live: ["live", "#D4FF3F"], draft: ["draft", "#E4E4E7"], review: ["reported", "#FF6A2B"], held: ["held by AI check", "#FF6A2B"], removed: ["removed", "#E4E4E7"] };

const BAR_BTN = "min-h-11 cursor-pointer rounded-full border-2 px-4 text-sm font-extrabold";
const PAGE_BTN = "flex size-12 cursor-pointer items-center justify-center rounded-full border-[2.5px] border-ink disabled:cursor-default disabled:opacity-40";
const TH = "px-2.5 py-3.5";

export default function BankView() {
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState<"all" | SubjectName>("all");
  const [difficulty, setDifficulty] = useState("all");
  const [source, setSource] = useState<Source | "all">("all");
  const [status, setStatus] = useState<(typeof STATUSES)[number][0]>("all");
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  // Which bulk action is asking for a second step.
  const [asking, setAsking] = useState<"topic" | "delete" | null>(null);
  const [newSubject, setNewSubject] = useState<SubjectName>("J&K GK");
  const [newTopic, setNewTopic] = useState("");

  const [busy, setBusy] = useState(false);
  const q = useDebounced(search.trim());
  const params = new URLSearchParams({ q, subject, difficulty, source, status, page: String(page), per: String(PER_PAGE) });
  const { data, mutate } = useApi<QuestionPage>(`/api/admin/questions?${params}`, { keepPreviousData: true });
  const rows = data?.rows ?? [];
  const bankTotal = data?.bankTotal ?? 0;
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const at = Math.min(page, pages - 1);
  const selected = picked;
  const n = selected.length;
  const counted = `${n} ${n === 1 ? "question" : "questions"}`;
  const filtered = total !== bankTotal;

  /** Changing a filter goes back to the first page and drops the selection. */
  function filter<T>(set: (v: T) => void) {
    return (v: T) => {
      set(v);
      setPage(0);
      setPicked([]);
      setAsking(null);
    };
  }

  async function run(work: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await work();
      toast(message);
      setPicked([]);
      setAsking(null);
      await mutate();
      void refreshAll("/api/admin/overview");
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const hide = () => run(() => api("/api/admin/questions", { method: "PATCH", body: { ids: selected, status: "draft" } }), `${counted} hidden from mocks.`);

  // Questions students have answered are only hidden, so their scores stay right.
  const remove = () => run(() => api(`/api/admin/questions?ids=${encodeURIComponent(selected.join(","))}`, { method: "DELETE" }), `${counted} deleted.`);

  function moveTopic(e: React.FormEvent) {
    e.preventDefault();
    const topic = newTopic.trim();
    if (!topic) return toast("type a topic name first.");
    void run(async () => {
      await api("/api/admin/questions", { method: "PATCH", body: { ids: selected, subject: newSubject, topic } });
      setNewTopic("");
    }, `${counted} moved to ${newSubject} › ${topic}.`);
  }

  return (
    <main className={`${MAIN} gap-6`}>
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <Kicker>ADMIN · QUESTION BANK</Kicker>
          <Title>the <Accent>vault</Accent></Title>
          <Lede>{bankTotal.toLocaleString("en-IN")} questions. Mocks pull originals from here, and the AI writes new ones using these as its source.</Lede>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/questions/new" className={`${PILL} bg-lime shadow-[4px_4px_0_#0B0B0F]`}><Icon name="plus" stroke={2.6} />Add a question</Link>
          <Link href="/admin/import" className={`${PILL} bg-white`}><Icon name="upload" stroke={2.2} />Import a PDF</Link>
        </div>
      </header>

      <section aria-label="Find questions" className="flex flex-col gap-3.5 rounded-3xl border-[2.5px] border-ink bg-white p-[18px]">
        <div className="flex flex-wrap items-end gap-3">
          <label className={`${LABEL} flex-[3_1_280px]`}>
            SEARCH
            <span className="flex min-h-12 items-center gap-2 rounded-[14px] border-[2.5px] border-ink bg-white px-3.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-electric">
              <Icon name="search" />
              <input type="search" value={search} onChange={(e) => filter(setSearch)(e.target.value)} placeholder="words in the question, an answer, or a question ID" className="min-w-0 flex-1 text-[15px] font-semibold tracking-normal outline-none" />
            </span>
          </label>
          <label className={`${LABEL} flex-[1_1_180px]`}>
            SUBJECT
            <select value={subject} onChange={(e) => filter(setSubject)(e.target.value as "all" | SubjectName)} className={FIELD}>
              <option value="all">All subjects</option>
              {SUBJECT_NAMES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className={`${LABEL} flex-[1_1_160px]`}>
            DIFFICULTY
            <select value={difficulty} onChange={(e) => filter(setDifficulty)(e.target.value)} className={FIELD}>
              <option value="all">Any</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-x-7 gap-y-3.5">
          <div role="group" aria-label="Source" className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[13px] font-extrabold tracking-[0.06em]">SOURCE</span>
            {SOURCES.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={source === id} onClick={() => filter(setSource)(id)} className={chip(source === id)}>{label}</button>
            ))}
          </div>
          <div role="group" aria-label="Status" className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[13px] font-extrabold tracking-[0.06em]">STATUS</span>
            {STATUSES.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={status === id} onClick={() => filter(setStatus)(id)} className={chip(status === id)}>{label}</button>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Questions" className="flex flex-col gap-3">
        <div className={`flex min-h-[60px] flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-[18px] px-4 py-2 ${n ? "bg-ink text-white" : ""}`}>
          {n === 0 && (
            <>
              <span className="text-[15px] font-bold" aria-live="polite">
                Showing {rows.length} of {(filtered ? total : bankTotal).toLocaleString("en-IN")} · tick questions to change many at once
              </span>
              <span className="text-sm font-bold text-zinc-700">Sorted by: newest first</span>
            </>
          )}
          {n > 0 && asking === null && (
            <>
              <span className="text-[15px] font-extrabold" aria-live="polite">{counted} selected</span>
              <span className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setAsking("topic")} className={`${BAR_BTN} border-white`}>Change topic</button>
                <button type="button" onClick={hide} disabled={busy} className={`${BAR_BTN} border-white`}>Hide from mocks</button>
                <button type="button" onClick={() => setAsking("delete")} className={`${BAR_BTN} border-orange bg-orange text-ink`}>Delete</button>
                <button type="button" onClick={() => setPicked([])} className="min-h-11 cursor-pointer px-3 text-sm font-bold text-zinc-300 underline">Clear</button>
              </span>
            </>
          )}
          {n > 0 && asking === "delete" && (
            <>
              <span className="text-[15px] font-extrabold">Delete {counted} for good?</span>
              <span className="flex flex-wrap gap-2">
                <button type="button" onClick={remove} disabled={busy} className={`${BAR_BTN} border-orange bg-orange text-ink`}>Yes, delete</button>
                <button type="button" onClick={() => setAsking(null)} className={`${BAR_BTN} border-white`}>Keep them</button>
              </span>
            </>
          )}
          {n > 0 && asking === "topic" && (
            <form onSubmit={moveTopic} className="flex flex-1 flex-wrap items-center gap-2">
              <span className="text-[15px] font-extrabold">Move {counted} to</span>
              <select aria-label="New subject" value={newSubject} onChange={(e) => setNewSubject(e.target.value as SubjectName)} className={`${FIELD} flex-[0_1_180px]`}>
                {SUBJECT_NAMES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <input aria-label="New topic" value={newTopic} onChange={(e) => setNewTopic(e.target.value)} placeholder="topic, e.g. Dogra rule" autoFocus className={`${FIELD} flex-[1_1_180px]`} />
              <button type="submit" disabled={busy} className={`${BAR_BTN} border-lime bg-lime text-ink`}>Move</button>
              <button type="button" onClick={() => setAsking(null)} className={`${BAR_BTN} border-white`}>Cancel</button>
            </form>
          )}
        </div>

        {/* "relative" keeps the screen-reader-only column headings inside the scroll box. */}
        <div className="relative overflow-x-auto rounded-3xl border-[2.5px] border-ink bg-white">
          <table className="w-full min-w-[980px] border-collapse text-[15px]">
            <thead>
              <tr className="border-b-[2.5px] border-ink text-left text-xs font-extrabold tracking-[0.1em]">
                <th scope="col" className={`${TH} w-11 pl-[18px]`}><span className="sr-only">Select</span></th>
                <th scope="col" className={TH}>QUESTION</th>
                <th scope="col" className={TH}>TOPIC</th>
                <th scope="col" className={TH}>SOURCE</th>
                <th scope="col" className={`${TH} text-right`}>USED</th>
                <th scope="col" className={`${TH} text-right`}>GOT RIGHT</th>
                <th scope="col" className={TH}>STATUS</th>
                <th scope="col" className={`${TH} pr-[18px]`}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const on = selected.includes(r.id);
                const [label, bg] = SOURCE_TAG[r.source];
                const [state, dot] = STATUS_TAG[r.status];
                return (
                  <tr key={r.id} className="border-b-[1.5px] border-zinc-200 align-middle last:border-0 hover:bg-[#faf8f2]">
                    <td className="py-2.5 pr-2.5 pl-[18px]">
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={`Select question ${r.id}`}
                        onClick={() => { setPicked(on ? selected.filter((x) => x !== r.id) : [...selected, r.id]); setAsking(null); }}
                        className={`flex size-7 cursor-pointer items-center justify-center rounded-lg border-[2.5px] border-ink ${on ? "bg-lime" : "bg-white"}`}
                      >
                        {on && <Check size={16} />}
                      </button>
                    </td>
                    <td className="max-w-[420px] px-2.5 py-3">
                      <span className="flex flex-col gap-[3px]">
                        <span className="leading-[1.35] font-bold">{r.q}</span>
                        <span className="text-[13px] font-semibold text-zinc-600">#{r.id} · answer: {answerText(r)}</span>
                      </span>
                    </td>
                    <td className="px-2.5 py-3 font-semibold text-zinc-700">{topicPath(r)}</td>
                    <td className="px-2.5 py-3">
                      <span className="inline-block rounded-full border-2 border-ink px-2.5 py-0.5 text-[13px] font-extrabold whitespace-nowrap" style={{ background: bg }}>
                        {r.source === "pyq" && r.year ? `${label} ${r.year}` : label}
                      </span>
                    </td>
                    <td className="px-2.5 py-3 text-right font-bold">{r.used}</td>
                    <td className="px-2.5 py-3 text-right font-extrabold">{r.right === null ? "–" : `${r.right}%`}</td>
                    <td className="px-2.5 py-3">
                      <span className="inline-flex items-center gap-1.5 font-bold whitespace-nowrap">
                        <span aria-hidden="true" className="size-[11px] rounded-full border-2 border-ink" style={{ background: dot }} />
                        {state}
                      </span>
                    </td>
                    <td className="py-2.5 pr-[18px] pl-2.5">
                      <Link href={`/admin/questions/new?id=${r.id}`} aria-label={`Edit question ${r.id}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border-2 border-ink px-3 text-sm font-extrabold hover:bg-lime">Edit</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {data && rows.length === 0 && <p className="p-6 text-center font-serif text-[26px] italic">nothing matches. try fewer filters.</p>}
          {!data && <p className="p-6 text-center font-serif text-[26px] italic" aria-busy="true">loading the vault…</p>}
        </div>

        <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-bold text-zinc-700">Page {at + 1} of {pages}</span>
          <span className="flex gap-2">
            <button type="button" aria-label="Previous page" disabled={at === 0} onClick={() => setPage(at - 1)} className={`${PAGE_BTN} bg-white`}><Icon name="left" stroke={2.6} /></button>
            <button type="button" aria-label="Next page" disabled={at === pages - 1} onClick={() => setPage(at + 1)} className={`${PAGE_BTN} bg-lime`}><Icon name="right" stroke={2.6} /></button>
          </span>
        </nav>
      </section>
    </main>
  );
}
