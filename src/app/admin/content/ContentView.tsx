"use client";

import { useState } from "react";
import { Accent, CARD, FIELD, H2, Kicker, LABEL, Lede, MAIN, PILL, TAG, Title, chip } from "@/components/admin";
import { toast } from "@/components/toast";
import { api, errorText, useApi } from "@/lib/api";
import type { CADay, ExamRow } from "@/lib/types";

type Story = CADay["stories"][number];
type DayData = CADay & { categories: string[] };
type StoryForm = { category: string; headline: string; summary: string; angle: string };

const AREA = "w-full resize-y rounded-[14px] border-[2.5px] border-ink bg-white px-3.5 py-3 text-[15px] leading-normal font-semibold tracking-normal text-ink focus:outline-3 focus:outline-offset-2 focus:outline-electric";
const BLANK: StoryForm = { category: "J&K", headline: "", summary: "", angle: "" };

/** Today in India, as YYYY-MM-DD. */
const istToday = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
const shift = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * 86400_000).toISOString().slice(0, 10);
const nice = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export default function ContentView() {
  return (
    <main className={`${MAIN} gap-8`}>
      <header className="flex flex-col gap-2.5">
        <Kicker>ADMIN · CURRENT AFFAIRS &amp; DATES</Kicker>
        <Title>today&apos;s <Accent>news</Accent>, exam day</Title>
        <Lede>Stories and one-liners show on the current affairs page the moment you save them. Exam dates drive the countdown on every student&apos;s dashboard.</Lede>
      </header>
      <CurrentAffairs />
      <ExamDates />
    </main>
  );
}

/* ── Current affairs ──────────────────────────────────────────────── */

function CurrentAffairs() {
  const [day, setDay] = useState(istToday);
  const { data, mutate } = useApi<DayData>(`/api/admin/current-affairs?day=${day}`);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState<StoryForm>(BLANK);
  const [lines, setLines] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const shownLines = lines ?? (data?.oneLiners.map((l) => l.text).join("\n") ?? "");

  function open(s: Story | null) {
    setEditing(s ? s.id : "new");
    setForm(s ? { category: s.category, headline: s.headline, summary: s.summary, angle: s.angle } : BLANK);
  }

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await work();
      toast(done);
      await mutate();
      return true;
    } catch (e) {
      toast(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveStory(e: React.FormEvent) {
    e.preventDefault();
    const body = { day, ...form, headline: form.headline.trim(), summary: form.summary.trim(), angle: form.angle.trim(), position: data?.stories.length ?? 0 };
    const ok = await run(
      () => (editing === "new" ? api("/api/admin/current-affairs", { body }) : api(`/api/admin/current-affairs/${editing}`, { method: "PUT", body })),
      editing === "new" ? "story added." : "story saved.",
    );
    if (ok) setEditing(null);
  }

  function remove(s: Story) {
    if (!confirm(`Delete “${s.headline}”?`)) return;
    void run(() => api(`/api/admin/current-affairs/${s.id}`, { method: "DELETE" }), "story deleted.");
  }

  async function saveLines() {
    const list = shownLines.split("\n").map((l) => l.trim()).filter(Boolean);
    if (list.some((l) => l.length < 5)) return toast("each one-liner needs at least a few words.");
    const ok = await run(() => api("/api/admin/current-affairs/lines", { method: "PUT", body: { day, lines: list } }), `${list.length} one-liners saved.`);
    if (ok) setLines(null);
  }

  return (
    <section aria-labelledby="ca-h" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="ca-h" className={H2}>current affairs</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => { setDay(shift(day, -1)); setLines(null); setEditing(null); }} className={chip(false)} aria-label="Day before">←</button>
          <label className="sr-only" htmlFor="ca-day">Day</label>
          <input id="ca-day" type="date" value={day} max={shift(istToday(), 1)} onChange={(e) => { if (e.target.value) { setDay(e.target.value); setLines(null); setEditing(null); } }} className={`${FIELD} w-auto`} />
          <button type="button" disabled={day >= shift(istToday(), 1)} onClick={() => { setDay(shift(day, 1)); setLines(null); setEditing(null); }} className={`${chip(false)} disabled:opacity-40`} aria-label="Next day">→</button>
          {day !== istToday() && <button type="button" onClick={() => { setDay(istToday()); setLines(null); }} className={chip(false)}>Today</button>}
        </div>
      </div>
      <p className="text-[15px] font-bold text-zinc-700">{nice(day)} · {data ? `${data.stories.length} ${data.stories.length === 1 ? "story" : "stories"}, ${data.oneLiners.length} one-liners` : "loading…"}</p>

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[3_1_460px] flex-col gap-3">
          {data?.stories.map((s) =>
            editing === s.id ? (
              <StoryEditor key={s.id} form={form} setForm={setForm} categories={data.categories} busy={busy} onSubmit={saveStory} onCancel={() => setEditing(null)} />
            ) : (
              <article key={s.id} className={`${CARD} flex flex-col gap-2 p-4`}>
                <span className="flex flex-wrap items-center gap-2">
                  <span className={`${TAG} bg-lime`}>{s.category}</span>
                </span>
                <h3 className="font-display text-xl leading-tight font-extrabold tracking-[-0.02em]">{s.headline}</h3>
                <p className="text-[15px] leading-normal font-semibold text-zinc-700">{s.summary}</p>
                <p className="rounded-xl border-2 border-ink bg-cream px-3 py-2 text-sm font-bold">{s.angle}</p>
                <span className="flex gap-2">
                  <button type="button" onClick={() => open(s)} className={`${PILL} min-h-11 bg-white`}>Edit</button>
                  <button type="button" disabled={busy} onClick={() => remove(s)} className={`${PILL} min-h-11`}>Delete</button>
                </span>
              </article>
            ),
          )}
          {data && data.stories.length === 0 && editing !== "new" && (
            <p className="rounded-3xl border-[2.5px] border-dashed border-ink bg-white p-5 text-center font-serif text-2xl italic">nothing for this day yet.</p>
          )}
          {editing === "new" && data ? (
            <StoryEditor form={form} setForm={setForm} categories={data.categories} busy={busy} onSubmit={saveStory} onCancel={() => setEditing(null)} />
          ) : (
            <button type="button" onClick={() => open(null)} className={`${PILL} self-start bg-lime shadow-[4px_4px_0_#0B0B0F]`}>Add a story</button>
          )}
        </div>

        <div className={`${CARD} flex min-w-0 flex-[2_1_300px] flex-col gap-3 p-4`}>
          <h3 className="font-display text-xl font-extrabold">one-liners</h3>
          <label className={LABEL}>
            ONE PER LINE · QUICK FACTS STUDENTS REVISE IN A MINUTE
            <textarea rows={10} value={shownLines} onChange={(e) => setLines(e.target.value)} placeholder={"Chenab rail bridge: Reasi district, 359 m above the river.\n…"} className={AREA} />
          </label>
          <span className="flex flex-wrap gap-2">
            <button type="button" disabled={busy || lines === null} onClick={saveLines} className={`${PILL} bg-lime`}>Save one-liners</button>
            {lines !== null && <button type="button" onClick={() => setLines(null)} className={PILL}>Undo changes</button>}
          </span>
        </div>
      </div>
    </section>
  );
}

function StoryEditor({ form, setForm, categories, busy, onSubmit, onCancel }: {
  form: StoryForm; setForm: (f: StoryForm) => void; categories: string[]; busy: boolean; onSubmit: (e: React.FormEvent) => void; onCancel: () => void;
}) {
  return (
    <form onSubmit={onSubmit} className={`${CARD} flex flex-col gap-3 p-4 shadow-hard`}>
      <label className={LABEL}>
        CATEGORY
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={FIELD}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className={LABEL}>
        HEADLINE
        <input value={form.headline} maxLength={160} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="e.g. Chenab bridge marks a year of trains" className={FIELD} />
      </label>
      <label className={LABEL}>
        WHAT HAPPENED
        <textarea rows={3} value={form.summary} maxLength={800} onChange={(e) => setForm({ ...form, summary: e.target.value })} className={AREA} />
      </label>
      <label className={LABEL}>
        HOW AN EXAM MIGHT ASK IT
        <input value={form.angle} maxLength={300} onChange={(e) => setForm({ ...form, angle: e.target.value })} placeholder="e.g. Asked as: in which district is the Chenab rail bridge?" className={FIELD} />
      </label>
      <span className="flex gap-2">
        <button type="submit" disabled={busy} className={`${PILL} bg-lime`}>Save story</button>
        <button type="button" onClick={onCancel} className={PILL}>Cancel</button>
      </span>
    </form>
  );
}

/* ── Exam dates ───────────────────────────────────────────────────── */

function ExamDates() {
  const { data, mutate } = useApi<{ exams: ExamRow[] }>("/api/admin/exams");
  const [fresh, setFresh] = useState("");
  return (
    <section aria-labelledby="ex-h" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="ex-h" className={H2}>exam dates</h2>
        <p className="text-[15px] font-semibold text-zinc-700">Only fill a date in once JKSSB has announced it. Students see the countdown and the link to the notice.</p>
      </div>
      <div className="flex flex-col gap-2.5">
        {data?.exams.map((x) => <ExamRowEditor key={`${x.name}-${x.updatedAt}`} exam={x} onSaved={(rows) => mutate({ exams: rows }, { revalidate: false })} />)}
        {data && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = fresh.trim();
              if (name.length < 2) return toast("type the exam's name.");
              if (data.exams.some((x) => x.name.toLowerCase() === name.toLowerCase())) return toast("that exam is already listed.");
              api<{ exams: ExamRow[] }>("/api/admin/exams", { method: "PUT", body: { name, examDate: null, notificationUrl: null } })
                .then((r) => { void mutate(r, { revalidate: false }); setFresh(""); toast("exam added. set its date when it's announced."); })
                .catch((err) => toast(errorText(err)));
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input aria-label="New exam name" value={fresh} onChange={(e) => setFresh(e.target.value)} placeholder="Add an exam, e.g. Forester" className={`${FIELD} max-w-xs`} />
            <button type="submit" className={`${PILL} bg-white`}>Add exam</button>
          </form>
        )}
      </div>
    </section>
  );
}

function ExamRowEditor({ exam, onSaved }: { exam: ExamRow; onSaved: (rows: ExamRow[]) => void }) {
  const [date, setDate] = useState(exam.examDate ?? "");
  const [url, setUrl] = useState(exam.notificationUrl ?? "");
  const [busy, setBusy] = useState(false);
  const dirty = date !== (exam.examDate ?? "") || url !== (exam.notificationUrl ?? "");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ exams: ExamRow[] }>("/api/admin/exams", { method: "PUT", body: { name: exam.name, examDate: date || null, notificationUrl: url.trim() || null } });
      onSaved(r.exams);
      toast(`${exam.name} saved.`);
    } catch (err) {
      toast(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className={`${CARD} flex flex-wrap items-end gap-3 px-4 py-3`}>
      <span className="flex-[1_1_160px] font-display text-lg font-extrabold">{exam.name}</span>
      <label className={`${LABEL} flex-[0_1_180px]`}>
        EXAM DATE
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={FIELD} />
      </label>
      <label className={`${LABEL} flex-[2_1_260px]`}>
        OFFICIAL NOTICE (HTTPS LINK)
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://jkssb.nic.in/…" className={FIELD} />
      </label>
      <button type="submit" disabled={!dirty || busy} className={`${PILL} bg-lime`}>Save</button>
    </form>
  );
}
