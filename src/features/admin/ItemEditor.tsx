"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { SayButton } from "@/design/audio";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Sheet, toast } from "@/design/overlay";
import { Button, Segmented, Switch } from "@/design/ui";
import { ACCENTED, BLANK, ITEM_SCHEMAS, issues, type ItemType } from "@/content/schemas";
import { api, errorText, refreshAll, useApi } from "@/lib/api";
import { LoadError, PageSkeleton } from "../app/Loadable";
import { AdminTitle, Panel } from "./AdminShell";
import { TYPE_ONE } from "./Library";
import type { ItemFull } from "./types";

/** Optional fields each type can have, shown as empty boxes until filled. */
const OPTIONAL: Partial<Record<ItemType, Record<string, unknown>>> = {
  word: { elsewhere: "" },
  phrase: { careful: "", vibe: "" },
  grammar: { varies: { uk: "", us: "", au: "" } },
};

/** Labels and hints for the fields people edit most. */
const HELP: Record<string, string> = {
  ipa: "International Phonetic Alphabet, between slashes: /ˈnækəd/",
  elsewhere: "How the other accents say it, e.g. “US: beat · AU: wrecked”",
  set: "The flashcard set it belongs to, e.g. Feelings, Money",
  formality: "One of: slang, casual, everyday, work",
  when: "When to use it, in one line",
  careful: "A warning, if it can land badly",
  vibe: "Who says it most, e.g. “Under 30s”",
  answer: "Which option is right, counting from 0",
  ms: "Rough length in milliseconds, used for display",
  minutes: "About how long it takes",
  focus: "The tricky part, e.g. “The T and the R”",
  lines: "The dialogue: [{ \"who\": \"Barista\", \"text\": \"…\" }]",
  questions: "Questions about the clip. Each is a choice ({kind, prompt, options, answer, why}) or a gap ({kind, before, after, options, answer, why})",
  turns: "The conversation: lines from “them”, and “you” turns with options to pick (mark the most natural with \"best\": true)",
  partner: "Who the learner talks to: { \"name\": …, \"role\": … }",
  say: "A line using it in each accent",
  varies: "How each accent says it, if they differ",
};

const LABEL: Record<string, string> = { ipa: "IPA", ms: "Length (ms)", uk: "British", us: "American", au: "Australian" };
const human = (k: string) => LABEL[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

type Draft = { accent: AccentId | null; data: Record<string, unknown>; plus: boolean; published: boolean };

/** Fills in the optional fields and turns nested values into editable JSON text. */
function toForm(type: ItemType, data: Record<string, unknown>) {
  const full = { ...BLANK[type], ...(OPTIONAL[type] ?? {}), ...data };
  const text: Record<string, string> = {};
  for (const [k, v] of Object.entries(full)) if (typeof v === "object" && v !== null) text[k] = JSON.stringify(v, null, 2);
  return { full, text };
}

/** Back from the form: JSON boxes parsed, empty optional fields dropped. */
function fromForm(type: ItemType, full: Record<string, unknown>, text: Record<string, string>) {
  const out: Record<string, unknown> = {};
  const bad: string[] = [];
  for (const [k, v] of Object.entries(full)) {
    if (k in text) {
      try {
        out[k] = JSON.parse(text[k]);
      } catch {
        bad.push(`${k}: isn't valid JSON`);
      }
    } else out[k] = v;
  }
  for (const k of Object.keys(OPTIONAL[type] ?? {})) {
    const v = out[k];
    if (v === "" || v === undefined) delete out[k];
    if (v && typeof v === "object" && Object.values(v).every((x) => !x)) delete out[k];
    if (v && typeof v === "object" && !Array.isArray(v)) out[k] = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== ""));
  }
  return { data: out, bad };
}

function Form({ type, initial, id }: { type: ItemType; initial: Draft; id?: string }) {
  const router = useRouter();
  const start = useMemo(() => toForm(type, initial.data), [type, initial.data]);
  const [full, setFull] = useState(start.full);
  const [text, setText] = useState(start.text);
  const [accent, setAccent] = useState<AccentId | null>(initial.accent ?? (ACCENTED[type] ? "uk" : null));
  const [plus, setPlus] = useState(initial.plus);
  const [published, setPublished] = useState(initial.published);
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const { data, bad } = fromForm(type, full, text);
  const check = ITEM_SCHEMAS[type].safeParse(data);
  const problems = [...bad, ...(check.success ? [] : issues(check.error))];

  const save = async () => {
    if (problems.length) return;
    setBusy(true);
    setServerErr(null);
    try {
      const body = { type, accent: ACCENTED[type] ? accent : null, data, plus, published };
      const out = await api<ItemFull>(id ? `/api/admin/items/${encodeURIComponent(id)}` : "/api/admin/items", { method: id ? "PUT" : "POST", body });
      toast(id ? "Saved" : "Added to the library", { icon: "check", tone: "good" });
      refreshAll("/api/admin/items");
      refreshAll("/api/content");
      if (!id) router.replace(`/admin/content/${encodeURIComponent(out.id)}`);
    } catch (e) {
      setServerErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!id) return;
    setBusy(true);
    try {
      await api(`/api/admin/items/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Deleted", { icon: "trash" });
      refreshAll("/api/admin/items");
      router.push("/admin/content");
    } catch (e) {
      setServerErr(errorText(e));
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  };

  const say = typeof full.word === "string" ? full.word : typeof full.text === "string" ? full.text : "";

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Panel>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          {ACCENTED[type] && (
            <div>
              <p className="mb-2 text-sm font-semibold">Accent</p>
              <Segmented
                label="Accent"
                value={accent ?? "uk"}
                onChange={(a: AccentId) => setAccent(a)}
                options={ACCENT_ORDER.map((a) => ({ value: a, label: ACCENTS[a].name }))}
                render={(o) => (
                  <>
                    <AccentBadge id={o.value as AccentId} size={20} /> {o.label}
                  </>
                )}
              />
            </div>
          )}
          {Object.entries(full).map(([k, v]) => {
            const fid = `f-${k}`;
            const optional = k in (OPTIONAL[type] ?? {});
            const fieldErr = problems.find((x) => x.startsWith(`${k}:`) || x.startsWith(`${k}.`));
            return (
              <div key={k} className="flex flex-col gap-1.5">
                <label htmlFor={fid} className="text-sm font-semibold">
                  {human(k)} {optional && <span className="font-normal text-mute">(optional)</span>}
                </label>
                {k in text ? (
                  <textarea
                    id={fid}
                    value={text[k]}
                    onChange={(e) => setText((t) => ({ ...t, [k]: e.target.value }))}
                    spellCheck={false}
                    rows={Math.min(18, Math.max(4, text[k].split("\n").length + 1))}
                    className="w-full rounded-2xl bg-paper px-4 py-3 font-mono text-[13px] leading-relaxed ring-1 ring-night/10 outline-none focus:ring-2 focus:ring-night"
                  />
                ) : typeof v === "number" ? (
                  <input id={fid} type="number" value={v} onChange={(e) => setFull((f) => ({ ...f, [k]: Number(e.target.value) }))} className="min-h-11 w-40 rounded-xl bg-white px-3 ring-1 ring-night/15 outline-none focus:ring-2 focus:ring-night" />
                ) : k === "formality" ? (
                  <select id={fid} value={String(v)} onChange={(e) => setFull((f) => ({ ...f, [k]: e.target.value }))} className="min-h-11 w-48 rounded-xl bg-white px-3 ring-1 ring-night/15">
                    {["slang", "casual", "everyday", "work"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                ) : String(v).length > 70 || ["meaning", "example", "tip", "why", "when", "goal", "prompt", "note", "careful"].includes(k) ? (
                  <textarea id={fid} value={String(v ?? "")} onChange={(e) => setFull((f) => ({ ...f, [k]: e.target.value }))} rows={2} className="w-full rounded-xl bg-white px-3 py-2.5 ring-1 ring-night/15 outline-none focus:ring-2 focus:ring-night" />
                ) : (
                  <input id={fid} value={String(v ?? "")} onChange={(e) => setFull((f) => ({ ...f, [k]: e.target.value }))} className="min-h-11 w-full rounded-xl bg-white px-3 ring-1 ring-night/15 outline-none focus:ring-2 focus:ring-night" />
                )}
                {fieldErr ? (
                  <p className="flex items-center gap-1.5 text-[13px] font-medium text-bad">
                    <Icon name="info" size={14} /> {fieldErr.slice(fieldErr.indexOf(":") + 1).trim()}
                  </p>
                ) : (
                  HELP[k] && <p className="text-[13px] text-mute">{HELP[k]}</p>
                )}
              </div>
            );
          })}
          <div className="divide-y divide-night/[0.06] border-t border-night/[0.06]">
            <Switch checked={published} onChange={setPublished} label="Published" description="Drafts are hidden from learners and from new lessons." />
            <Switch checked={plus} onChange={setPlus} label="Plus only" description={type === "scenario" ? "Free learners see it locked." : "Marks it as Plus content."} />
          </div>
          {(problems.length > 0 || serverErr) && (
            <div role="alert" className="rounded-2xl bg-bad-tint p-4 text-[14px] text-bad">
              <p className="font-semibold">{serverErr ? "Couldn't save" : "Fix these to save"}</p>
              <ul className="mt-1 list-disc pl-5">
                {serverErr && <li>{serverErr}</li>}
                {problems.slice(0, 8).map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" icon="check" disabled={busy || problems.length > 0}>
              {busy ? "Saving…" : id ? "Save changes" : "Add to library"}
            </Button>
            <Link href="/admin/content" className="text-[15px] font-semibold text-mute hover:text-night">
              Cancel
            </Link>
            {id && (
              <Button variant="ghost" icon="trash" className="ml-auto text-bad" onClick={() => setConfirm(true)}>
                Delete
              </Button>
            )}
          </div>
        </form>
      </Panel>
      <aside className="flex flex-col gap-4">
        {say && (
          <Panel title="Hear it">
            <div className="flex items-center gap-3">
              <SayButton text={say} accent={accent ?? "uk"} />
              <span className="voice text-[22px] leading-tight">{say}</span>
            </div>
            <p className="mt-2 text-[13px] text-mute">Played with this device&apos;s {ACCENTS[accent ?? "uk"].name} voice, as learners hear it.</p>
          </Panel>
        )}
        <Panel title="How saving works">
          <ul className="flex flex-col gap-2 text-[14px] text-night/80">
            <li>Every field is checked before it&apos;s saved, here and on the server.</li>
            <li>Learners see changes within a minute.</li>
            <li>Items used in a lesson or a learner&apos;s history can&apos;t be deleted. Unpublish them instead.</li>
          </ul>
        </Panel>
      </aside>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Delete this item?" description="This can't be undone. If it's used anywhere, you'll be asked to unpublish it instead.">
        <div className="flex gap-2">
          <Button variant="soft" block onClick={() => setConfirm(false)}>
            Keep it
          </Button>
          <Button variant="danger" block icon="trash" onClick={remove} disabled={busy}>
            Delete
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

export function ItemEditor({ id }: { id: string }) {
  const { data, error, mutate } = useApi<ItemFull>(`/api/admin/items/${encodeURIComponent(id)}`, { revalidateOnFocus: false });
  if (error && !data) return <LoadError error={error} retry={() => mutate()} />;
  if (!data) return <PageSkeleton rows={1} />;
  const type = data.type as ItemType;
  return (
    <div>
      <Link href="/admin/content" className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-mute hover:text-night">
        <Icon name="arrowLeft" size={18} /> Library
      </Link>
      <AdminTitle title={data.title} sub={<span className="font-mono text-[13px]">{data.id}</span>} />
      {data.usedBy.length > 0 && (
        <p className="mb-4 text-[14px] text-mute">
          Used in{" "}
          {data.usedBy.map((l, i) => (
            <span key={l.id}>
              {i > 0 && ", "}
              <Link href={`/admin/lessons/${l.id}`} className="font-semibold text-night underline underline-offset-2">
                {l.title}
              </Link>
            </span>
          ))}
        </p>
      )}
      <Form key={data.updatedAt} type={type} id={data.id} initial={{ accent: data.accent, data: data.data as Record<string, unknown>, plus: data.plus, published: data.published }} />
    </div>
  );
}

export function NewItem({ type }: { type: ItemType }) {
  return (
    <div>
      <Link href="/admin/content" className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-mute hover:text-night">
        <Icon name="arrowLeft" size={18} /> Library
      </Link>
      <AdminTitle title={`New ${TYPE_ONE[type]}`} sub="Its id is made from the title when you save." />
      <Form type={type} initial={{ accent: null, data: {}, plus: false, published: true }} />
    </div>
  );
}
