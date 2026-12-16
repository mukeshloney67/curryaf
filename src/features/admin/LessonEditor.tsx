"use client";

import Link from "next/link";
import { useState } from "react";
import { ACCENTS } from "@/design/accents";
import { Icon, type IconName } from "@/design/icons";
import { toast } from "@/design/overlay";
import { Button, IconButton, Switch, Tag } from "@/design/ui";
import { KIND, type LessonKind } from "@/content/curriculum";
import { issues, LESSON_KINDS, lessonStep, lessonSteps } from "@/content/schemas";
import { api, errorText, refreshAll, useApi } from "@/lib/api";
import { LoadError, PageSkeleton } from "../app/Loadable";
import { AdminTitle, Panel } from "./AdminShell";
import type { Draft, LessonFull } from "./types";

type StepT = "intro" | "listen" | "card" | "match" | "gap" | "choice" | "speak";

const STEP: Record<StepT, { label: string; icon: IconName; template: Record<string, unknown> }> = {
  intro: { label: "Intro", icon: "sparkle", template: { t: "intro" } },
  listen: { label: "Listen and answer", icon: "headphones", template: { t: "listen", item: "clip:", text: "", prompt: "", options: ["", "", ""], answer: 0, why: "" } },
  card: { label: "Flashcard", icon: "cards", template: { t: "card", item: "word:" } },
  match: { label: "Match pairs", icon: "layers", template: { t: "match", items: [], pairs: [["", ""], ["", ""], ["", ""]] } },
  gap: { label: "Fill the gap", icon: "pen", template: { t: "gap", before: "", after: "", options: ["", "", ""], answer: 0, why: "" } },
  choice: { label: "Multiple choice", icon: "chat", template: { t: "choice", prompt: "", options: ["", "", ""], answer: 0, why: "" } },
  speak: { label: "Say it out loud", icon: "mic", template: { t: "speak", text: "", meaning: "" } },
};

/** A one-line description of a step, for the collapsed view. */
function gist(s: Record<string, unknown>) {
  const t = s.t as StepT;
  if (t === "card") return String(s.item ?? "");
  if (t === "match") return `${(s.pairs as unknown[] | undefined)?.length ?? 0} pairs`;
  if (t === "speak") return `“${s.text ?? ""}”`;
  if (t === "gap") return `${s.before ?? ""} ___ ${s.after ?? ""}`;
  return String(s.prompt ?? "");
}

type Row = { key: number; text: string };
let nextKey = 1;
const rowsOf = (steps: unknown[]): Row[] => steps.map((s) => ({ key: nextKey++, text: JSON.stringify(s, null, 2) }));

function StepCard({ row, i, count, onChange, onMove, onRemove }: { row: Row; i: number; count: number; onChange: (t: string) => void; onMove: (d: -1 | 1) => void; onRemove: () => void }) {
  const [open, setOpen] = useState(false);
  let parsed: Record<string, unknown> | null = null;
  let err: string[] = [];
  try {
    parsed = JSON.parse(row.text);
    const r = lessonStep.safeParse(parsed);
    if (!r.success) err = issues(r.error);
  } catch {
    err = ["This isn't valid JSON yet."];
  }
  const t = (parsed?.t as StepT) ?? "intro";
  const meta = STEP[t] ?? STEP.intro;
  return (
    <li className={`rounded-[20px] ring-1 ${err.length ? "bg-bad-tint/40 ring-bad/40" : "bg-white ring-night/[0.08]"}`}>
      <div className="flex items-center gap-3 p-3">
        <span className="w-6 text-center text-sm font-bold text-faint tabular">{i + 1}</span>
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-accent-deep">
          <Icon name={meta.icon} size={18} />
        </span>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="min-w-0 flex-1 text-left">
          <span className="block text-[14px] font-semibold">{meta.label}</span>
          <span className="block truncate text-[13px] text-mute">{parsed ? gist(parsed) : "…"}</span>
        </button>
        {err.length > 0 && <Tag tone="bad">Needs a fix</Tag>}
        <IconButton icon="chevronUp" label="Move up" onClick={() => onMove(-1)} disabled={i === 0} />
        <IconButton icon="chevronDown" label="Move down" onClick={() => onMove(1)} disabled={i === count - 1} />
        <IconButton icon="trash" label="Remove step" onClick={onRemove} />
      </div>
      {(open || err.length > 0) && (
        <div className="px-3 pb-3">
          <label className="sr-only" htmlFor={`step-${row.key}`}>
            Step {i + 1} as JSON
          </label>
          <textarea
            id={`step-${row.key}`}
            value={row.text}
            onChange={(e) => onChange(e.target.value)}
            spellCheck={false}
            rows={Math.min(20, row.text.split("\n").length + 1)}
            className="w-full rounded-2xl bg-paper px-4 py-3 font-mono text-[13px] leading-relaxed ring-1 ring-night/10 outline-none focus:ring-2 focus:ring-night"
          />
          {err.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-[13px] text-bad">
              {err.slice(0, 5).map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}

function Editor({ l, onSaved, ai }: { l: LessonFull; onSaved: () => void; ai: boolean }) {
  const [title, setTitle] = useState(l.title);
  const [kind, setKind] = useState<LessonKind>(l.kind);
  const [summary, setSummary] = useState(l.summary);
  const [learn, setLearn] = useState(l.learn.join("\n"));
  const [minutes, setMinutes] = useState(l.minutes);
  const [aura, setAura] = useState(l.aura);
  const [plus, setPlus] = useState(l.plus);
  const [published, setPublished] = useState(l.published);
  const [rows, setRows] = useState<Row[]>(() => rowsOf(l.steps as unknown[]));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [brief, setBrief] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [dirty, setDirty] = useState(false);

  const touch = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setDirty(true);
  };

  let steps: unknown[] | null = null;
  let stepErr: string | null = null;
  try {
    steps = rows.map((r) => JSON.parse(r.text));
    const r = lessonSteps.safeParse(steps);
    if (!r.success) stepErr = issues(r.error)[0];
  } catch {
    stepErr = "One of the steps isn't valid JSON.";
  }

  const save = async () => {
    if (!steps || stepErr) return;
    setBusy(true);
    setErr(null);
    try {
      await api(`/api/admin/lessons/${l.id}`, {
        method: "PUT",
        body: { title, kind, summary, learn: learn.split("\n").map((x) => x.trim()).filter(Boolean), minutes, aura, plus, published, steps },
      });
      toast("Lesson saved", { icon: "check", tone: "good" });
      refreshAll("/api/admin/units");
      setDirty(false);
      onSaved();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const draft = async () => {
    setDrafting(true);
    setErr(null);
    try {
      const d = await api<Draft>(`/api/admin/lessons/${l.id}/draft`, { body: { brief: brief.trim() || undefined } });
      setRows(rowsOf(d.steps));
      if (d.summary) setSummary(d.summary);
      if (d.learn.length) setLearn(d.learn.join("\n"));
      setDirty(true);
      toast(d.dropped ? `Draft ready. ${d.dropped} unusable ${d.dropped === 1 ? "step was" : "steps were"} left out.` : "Draft ready. Check it, then save.", { icon: "sparkle" });
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setDrafting(false);
    }
  };

  const move = (i: number, d: -1 | 1) => {
    setRows((r) => {
      const n = [...r];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });
    setDirty(true);
  };

  const input = "min-h-11 w-full rounded-xl bg-white px-3 ring-1 ring-night/15 outline-none focus:ring-2 focus:ring-night";

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-5">
        <Panel title="Details">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-sm font-semibold">Title</span>
              <input value={title} onChange={(e) => touch(setTitle)(e.target.value)} maxLength={80} className={input} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Kind</span>
              <select value={kind} onChange={(e) => touch(setKind)(e.target.value as LessonKind)} className={input}>
                {LESSON_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {KIND[k].label}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold">Minutes</span>
                <input type="number" min={1} max={30} value={minutes} onChange={(e) => touch(setMinutes)(Number(e.target.value))} className={input} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold">Aura</span>
                <input type="number" min={0} max={200} value={aura} onChange={(e) => touch(setAura)(Number(e.target.value))} className={input} />
              </label>
            </div>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-sm font-semibold">Summary</span>
              <textarea value={summary} onChange={(e) => touch(setSummary)(e.target.value)} rows={2} maxLength={300} className={`${input} py-2.5`} />
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-sm font-semibold">You&apos;ll learn</span>
              <textarea value={learn} onChange={(e) => touch(setLearn)(e.target.value)} rows={3} className={`${input} py-2.5`} />
              <span className="text-[13px] text-mute">One point per line, up to six. Leave empty to use the defaults for this kind of lesson.</span>
            </label>
          </div>
          <div className="mt-2 divide-y divide-night/[0.06]">
            <Switch checked={published} onChange={touch(setPublished)} label="Published" description="Unpublished lessons disappear from every learner's path." />
            <Switch checked={plus} onChange={touch(setPlus)} label="Plus bonus lesson" description="Free learners see it locked and skip past it." />
          </div>
        </Panel>

        <Panel title={`Steps (${rows.length})`} action={<span className="text-[13px] text-mute">Graded: every step except intro and flashcards</span>}>
          <ol className="flex flex-col gap-2">
            {rows.map((r, i) => (
              <StepCard
                key={r.key}
                row={r}
                i={i}
                count={rows.length}
                onChange={(text) => {
                  setRows((all) => all.map((x) => (x.key === r.key ? { ...x, text } : x)));
                  setDirty(true);
                }}
                onMove={(d) => move(i, d)}
                onRemove={() => {
                  setRows((all) => all.filter((x) => x.key !== r.key));
                  setDirty(true);
                }}
              />
            ))}
          </ol>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="add-step">
              Add a step
            </label>
            <select
              id="add-step"
              value=""
              onChange={(e) => {
                const t = e.target.value as StepT;
                if (!t) return;
                setRows((all) => [...all, ...rowsOf([STEP[t].template])]);
                setDirty(true);
              }}
              className="min-h-10 rounded-full bg-white px-4 text-[14px] font-semibold ring-1 ring-night/15"
            >
              <option value="">Add a step…</option>
              {(Object.keys(STEP) as StepT[]).map((t) => (
                <option key={t} value={t}>
                  {STEP[t].label}
                </option>
              ))}
            </select>
            <span className="text-[13px] text-mute">Items are referenced by id, like word:knackered. Find ids in the Library.</span>
          </div>
        </Panel>

        {(err || stepErr) && (
          <p role="alert" className="rounded-2xl bg-bad-tint p-4 text-[14px] text-bad">
            {err ?? `Fix the steps to save: ${stepErr}`}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" icon="check" onClick={save} disabled={busy || !!stepErr || !title.trim()}>
            {busy ? "Saving…" : "Save lesson"}
          </Button>
          {dirty && <span className="text-[14px] text-mute">Unsaved changes</span>}
        </div>
      </div>

      <aside className="flex flex-col gap-4">
        <Panel title="Draft with AI">
          {ai ? (
            <>
              <p className="text-[14px] text-mute">Claude builds a lesson from items already in the {ACCENTS[l.accent].name} library. It replaces the steps here; nothing is saved until you save.</p>
              <label className="mt-3 flex flex-col gap-1.5">
                <span className="text-sm font-semibold">Brief (optional)</span>
                <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={3} maxLength={600} placeholder="e.g. Focus on ordering food, keep it easy, end with a speak step." className="rounded-xl bg-white px-3 py-2.5 text-[14px] ring-1 ring-night/15 outline-none focus:ring-2 focus:ring-night" />
              </label>
              <Button variant="soft" icon="sparkle" className="mt-3" onClick={draft} disabled={drafting}>
                {drafting ? "Drafting…" : "Draft steps"}
              </Button>
            </>
          ) : (
            <p className="text-[14px] text-mute">
              AI isn&apos;t connected, or drafting is switched off.{" "}
              <Link href="/admin/ai" className="font-semibold text-night underline underline-offset-2">
                AI settings
              </Link>
            </p>
          )}
        </Panel>
        <Panel title="Uses these items">
          {l.refs.length === 0 ? (
            <p className="text-[14px] text-mute">No library items yet.</p>
          ) : (
            <ul className="flex flex-col gap-1.5 text-[14px]">
              {l.refs.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2">
                  <Link href={`/admin/content/${encodeURIComponent(r.id)}`} className="truncate font-semibold hover:underline">
                    {r.title}
                  </Link>
                  {!r.published && <Tag tone="mist">Draft</Tag>}
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Preview">
          <p className="text-[14px] text-mute">See it as a learner does. Your own account&apos;s access rules apply.</p>
          <Link href={`/lesson/${l.id}`} target="_blank" className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold underline underline-offset-4">
            Open the lesson page <Icon name="arrowUpRight" size={16} />
          </Link>
        </Panel>
      </aside>
    </div>
  );
}

export function LessonEditor({ id }: { id: string }) {
  const { data, error, mutate } = useApi<LessonFull>(`/api/admin/lessons/${encodeURIComponent(id)}`, { revalidateOnFocus: false });
  const { data: aiPage } = useApi<{ connected: boolean; settings: { drafting: boolean } }>("/api/admin/ai");
  if (error && !data) return <LoadError error={error} retry={() => mutate()} />;
  if (!data) return <PageSkeleton rows={1} />;
  const ai = !!(aiPage?.connected && aiPage.settings.drafting);
  return (
    <div data-accent={data.accent}>
      <Link href="/admin/lessons" className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-mute hover:text-night">
        <Icon name="arrowLeft" size={18} /> Lessons
      </Link>
      <AdminTitle
        title={data.title}
        sub={
          <>
            <span className="font-mono text-[13px]">{data.id}</span> · {ACCENTS[data.accent].long}, unit {data.unit?.position}: {data.unit?.title}
          </>
        }
      />
      <Editor key={data.updatedAt} l={data} onSaved={() => mutate()} ai={ai} />
    </div>
  );
}
