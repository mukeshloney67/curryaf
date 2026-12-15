"use client";

import { useState } from "react";
import { Accent, CARD, FIELD, H2, Kicker, LABEL, Lede, MAIN, PILL, TAG, Title } from "@/components/admin";
import { toast } from "@/components/toast";
import { api, ApiError, errorText, useApi } from "@/lib/api";
import type { AdminMock, ExamRow } from "@/lib/types";

type Area = "jk" | "static" | "ca" | "reasoning" | "english";
type Section = { label: string; count: number; areas: Area[] };

const AREAS: [Area, string][] = [["jk", "J&K GK"], ["static", "Static GK"], ["ca", "Current affairs"], ["reasoning", "Reasoning"], ["english", "English"]];
const PATTERN: Section[] = [
  { label: "General Awareness", count: 10, areas: ["static", "ca"] },
  { label: "J&K GK", count: 10, areas: ["jk"] },
  { label: "Reasoning", count: 10, areas: ["reasoning"] },
  { label: "English", count: 10, areas: ["english"] },
];
const TYPE_TAG: Record<AdminMock["type"], [string, string]> = { full: ["FULL MOCK", "#D4FF3F"], sectional: ["SECTIONAL", "#FFFFFF"], pyq: ["PAST PAPER", "#B9A6FF"] };

export default function MocksAdminView() {
  const { data, mutate } = useApi<{ mocks: AdminMock[] }>("/api/admin/mocks");
  const exams = useApi<{ exams: ExamRow[] }>("/api/admin/exams");
  const [busy, setBusy] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  const mocks = data?.mocks ?? [];
  // The Sunday live mocks are the ones with an opening time.
  const regular = mocks.filter((m) => !m.liveAt);
  const live = mocks.filter((m) => m.liveAt);

  async function change(m: AdminMock, work: () => Promise<{ mocks: AdminMock[] }>, done: string) {
    setBusy(m.id);
    try {
      const r = await work();
      await mutate(r, { revalidate: false });
      toast(done);
    } catch (e) {
      toast(e instanceof ApiError && e.code === "has_sittings" ? "students have sat this one. unpublish it instead, so their results stay." : errorText(e));
    } finally {
      setBusy(null);
    }
  }

  const patch = (m: AdminMock, body: { published?: boolean; pro?: boolean }, done: string) =>
    change(m, () => api(`/api/admin/mocks/${m.id}`, { method: "PATCH", body }), done);

  function remove(m: AdminMock) {
    if (!confirm(`Delete “${m.title}” for good?`)) return;
    void change(m, () => api(`/api/admin/mocks/${m.id}`, { method: "DELETE" }), "mock deleted.");
  }

  return (
    <main className={`${MAIN} gap-7`}>
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <Kicker>ADMIN · MOCK TESTS</Kicker>
          <Title>the <Accent>exam</Accent> hall</Title>
          <Lede>Full mocks and past papers students can sit. New mocks start unpublished so you can check them first. The Sunday live mock makes itself each week.</Lede>
        </div>
        {!making && <button type="button" onClick={() => setMaking(true)} className={`${PILL} bg-lime shadow-[4px_4px_0_#0B0B0F]`}>Make a new mock</button>}
      </header>

      {making && <NewMock exams={exams.data?.exams.map((x) => x.name) ?? []} onDone={(r) => { if (r) void mutate(r, { revalidate: false }); setMaking(false); }} />}

      <section aria-labelledby="mk-h" className="flex flex-col gap-3">
        <h2 id="mk-h" className={H2}>mocks and past papers</h2>
        {!data && <p className="font-serif text-2xl italic" aria-busy="true">loading…</p>}
        {regular.map((m) => {
          const [label, bg] = TYPE_TAG[m.type];
          return (
            <article key={m.id} className={`${CARD} flex flex-wrap items-center gap-x-5 gap-y-3 px-[18px] py-3.5 ${m.published ? "" : "border-dashed"}`}>
              <span className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className={TAG} style={{ background: bg }}>{label}</span>
                  {m.pro && <span className={`${TAG} bg-pink`}>PRO</span>}
                  {!m.published && <span className={`${TAG} bg-zinc-200`}>UNPUBLISHED</span>}
                </span>
                <span className="font-display text-xl font-extrabold tracking-[-0.02em]">{m.title}</span>
                <span className="text-sm font-bold text-zinc-700">{m.exam} · {m.questions} questions · {m.minutes} min · sat {m.sittings} {m.sittings === 1 ? "time" : "times"}</span>
              </span>
              <span className="flex flex-wrap gap-2">
                <button type="button" disabled={busy === m.id} onClick={() => patch(m, { published: !m.published }, m.published ? "unpublished. students can't start it now." : "published. students can sit it now.")} className={`${PILL} min-h-11 ${m.published ? "bg-white" : "bg-lime"}`}>
                  {m.published ? "Unpublish" : "Publish"}
                </button>
                <button type="button" disabled={busy === m.id} onClick={() => patch(m, { pro: !m.pro }, m.pro ? "open to everyone now." : "Pro only now.")} className={`${PILL} min-h-11 bg-white`}>
                  {m.pro ? "Make it free" : "Make it Pro"}
                </button>
                {m.sittings === 0 && <button type="button" disabled={busy === m.id} onClick={() => remove(m)} className={`${PILL} min-h-11`}>Delete</button>}
              </span>
            </article>
          );
        })}
      </section>

      {live.length > 0 && (
        <section aria-labelledby="lv-h" className="flex flex-col gap-3">
          <h2 id="lv-h" className={H2}>sunday live mocks</h2>
          <ul className="flex flex-col gap-2">
            {live.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border-2 border-ink bg-white px-4 py-2.5 text-[15px] font-bold">
                <span>{m.title}</span>
                <span className="text-zinc-700">{m.liveAt ? new Date(m.liveAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : ""} · {m.sittings} sat it</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function NewMock({ exams, onDone }: { exams: string[]; onDone: (r: { mocks: AdminMock[] } | null) => void }) {
  const [title, setTitle] = useState("");
  const [exam, setExam] = useState(exams[0] ?? "Patwari");
  const [minutes, setMinutes] = useState(40);
  const [pro, setPro] = useState(false);
  const [sections, setSections] = useState<Section[]>(PATTERN);
  const [busy, setBusy] = useState(false);
  const total = sections.reduce((n, s) => n + s.count, 0);

  const setSection = (i: number, change: Partial<Section>) => setSections((list) => list.map((s, j) => (j === i ? { ...s, ...change } : s)));

  async function make(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 4) return toast("give the mock a title.");
    if (sections.some((s) => !s.areas.length)) return toast("every section needs at least one subject.");
    setBusy(true);
    try {
      const r = await api<{ mocks: AdminMock[] }>("/api/admin/mocks", { body: { title: title.trim(), exam, minutes, pro, sections } });
      toast("mock made. check it, then publish it.");
      onDone(r);
    } catch (err) {
      toast(err instanceof ApiError && err.code === "bank_short" ? "the bank doesn't have enough live questions for every section yet. add more, or shrink a section." : errorText(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={make} className={`${CARD} flex flex-col gap-4 p-5 shadow-hard`}>
      <h2 className={H2}>new mock</h2>
      <div className="flex flex-wrap gap-3">
        <label className={`${LABEL} flex-[2_1_260px]`}>
          TITLE
          <input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Patwari Full Mock 03" className={FIELD} />
        </label>
        <label className={`${LABEL} flex-[1_1_180px]`}>
          EXAM
          <select value={exam} onChange={(e) => setExam(e.target.value)} className={FIELD}>
            {[...exams, "Any"].map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className={`${LABEL} flex-[0_1_120px]`}>
          MINUTES
          <input type="number" min={5} max={180} value={minutes} onChange={(e) => setMinutes(Math.max(5, Math.min(180, Number(e.target.value) || 5)))} className={FIELD} />
        </label>
      </div>
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2 text-[13px] font-extrabold tracking-[0.06em]">SECTIONS · {total} QUESTIONS IN ALL</legend>
        {sections.map((s, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2.5 rounded-2xl border-2 border-ink bg-cream px-3 py-2.5">
            <input aria-label={`Section ${i + 1} name`} value={s.label} onChange={(e) => setSection(i, { label: e.target.value })} className={`${FIELD} flex-[1_1_180px]`} />
            <input aria-label={`Section ${i + 1} questions`} type="number" min={1} max={100} value={s.count} onChange={(e) => setSection(i, { count: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })} className={`${FIELD} w-24`} />
            <span className="flex flex-wrap gap-1.5">
              {AREAS.map(([a, label]) => {
                const on = s.areas.includes(a);
                return (
                  <button key={a} type="button" aria-pressed={on} onClick={() => setSection(i, { areas: on ? s.areas.filter((x) => x !== a) : [...s.areas, a] })} className={`min-h-10 cursor-pointer rounded-full border-2 border-ink px-3 text-[13px] font-extrabold ${on ? "bg-ink text-white" : "bg-white"}`}>
                    {label}
                  </button>
                );
              })}
            </span>
            {sections.length > 1 && <button type="button" onClick={() => setSections((list) => list.filter((_, j) => j !== i))} className="min-h-10 cursor-pointer px-2 text-sm font-extrabold underline">Remove</button>}
          </div>
        ))}
        {sections.length < 6 && (
          <button type="button" onClick={() => setSections((list) => [...list, { label: "New section", count: 10, areas: ["static"] }])} className={`${PILL} min-h-11 self-start bg-white`}>Add a section</button>
        )}
      </fieldset>
      <label className="flex items-center gap-2.5 text-[15px] font-extrabold">
        <input type="checkbox" checked={pro} onChange={(e) => setPro(e.target.checked)} className="size-5 accent-[#0B0B0F]" />
        Pro only (and that exam&apos;s pack)
      </label>
      <span className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={`${PILL} bg-lime`}>{busy ? "building…" : "Build it from the bank"}</button>
        <button type="button" onClick={() => onDone(null)} className={PILL}>Cancel</button>
      </span>
    </form>
  );
}
