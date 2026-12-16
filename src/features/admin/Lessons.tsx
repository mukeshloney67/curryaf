"use client";

import Link from "next/link";
import { useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { toast } from "@/design/overlay";
import { Button, Segmented, Tag } from "@/design/ui";
import { KIND, STAGES } from "@/content/curriculum";
import { api, errorText, useApi } from "@/lib/api";
import { Loadable } from "../app/Loadable";
import { AdminTitle } from "./AdminShell";
import type { UnitWithLessons } from "./types";

function UnitCard({ u, onSaved }: { u: UnitWithLessons; onSaved: () => void }) {
  const [title, setTitle] = useState(u.title);
  const [blurb, setBlurb] = useState(u.blurb);
  const [published, setPublished] = useState(u.published);
  const [busy, setBusy] = useState(false);
  const dirty = title !== u.title || blurb !== u.blurb || published !== u.published;
  const save = async () => {
    setBusy(true);
    try {
      await api(`/api/admin/units/${encodeURIComponent(u.id)}`, { method: "PUT", body: { title, blurb, published } });
      toast("Unit saved", { icon: "check", tone: "good" });
      onSaved();
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="rounded-[24px] bg-white ring-1 ring-night/[0.06]" aria-label={`Unit ${u.position}: ${u.title}`}>
      <div className="flex flex-col gap-3 border-b border-night/[0.06] p-5 md:flex-row md:items-start">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-tint font-bold text-accent-deep">{u.position}</span>
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-2">
          <label className="sr-only" htmlFor={`t-${u.id}`}>
            Unit title
          </label>
          <input id={`t-${u.id}`} value={title} onChange={(e) => setTitle(e.target.value)} className="min-h-10 rounded-xl px-2 text-[18px] font-semibold ring-1 ring-transparent outline-none hover:ring-night/10 focus:ring-2 focus:ring-night" />
          <label className="sr-only" htmlFor={`b-${u.id}`}>
            Unit description
          </label>
          <input id={`b-${u.id}`} value={blurb} onChange={(e) => setBlurb(e.target.value)} className="min-h-9 rounded-xl px-2 text-[14px] text-mute ring-1 ring-transparent outline-none hover:ring-night/10 focus:ring-2 focus:ring-night" />
          <p className="px-2 text-[13px] text-mute">
            Stage {STAGES[u.stage]?.cefr}: {STAGES[u.stage]?.name}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[14px] font-semibold">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="size-4 accent-[var(--color-good)]" /> Published
          </label>
          {dirty && (
            <Button size="sm" variant="primary" onClick={save} disabled={busy || !title.trim()}>
              Save
            </Button>
          )}
        </div>
      </div>
      <ol className="divide-y divide-night/[0.05]">
        {u.lessons.map((l) => (
          <li key={l.id}>
            <Link href={`/admin/lessons/${l.id}`} className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 px-5 py-2.5 hover:bg-night/[0.02] sm:grid-cols-[32px_minmax(0,1fr)_130px_90px_auto]">
              <span className="text-center text-sm font-bold text-faint tabular">{l.position}</span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{l.title}</span>
                <span className="block font-mono text-[12px] text-mute">{l.id}</span>
              </span>
              <span className="hidden items-center gap-1.5 text-[14px] sm:flex">
                <Icon name={KIND[l.kind].icon} size={16} className="text-mute" /> {KIND[l.kind].label}
              </span>
              <span className="hidden text-[13px] text-mute tabular sm:block">
                {l.steps} steps · {l.minutes}m
              </span>
              <span className="flex gap-1.5">
                {l.plus && (
                  <Tag tone="aura" icon="crown">
                    Plus
                  </Tag>
                )}
                {!l.published && <Tag tone="mist">Draft</Tag>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Lessons() {
  const [accent, setAccent] = useState<AccentId>("uk");
  const { data, error, mutate } = useApi<{ units: UnitWithLessons[] }>(`/api/admin/units?accent=${accent}`);
  return (
    <div data-accent={accent}>
      <AdminTitle title="Lessons" sub="Each accent's path: units in order, and the lessons inside them. Open a lesson to edit its steps or draft new ones with AI.">
        <Segmented
          label="Accent"
          value={accent}
          onChange={setAccent}
          options={ACCENT_ORDER.map((a) => ({ value: a, label: ACCENTS[a].name }))}
          render={(o) => (
            <>
              <AccentBadge id={o.value as AccentId} size={20} /> {o.label}
            </>
          )}
        />
      </AdminTitle>
      <Loadable data={data} error={error} retry={() => mutate()}>
        {(d) => (
          <div className="flex flex-col gap-5">
            {d.units.map((u) => (
              <UnitCard key={u.id + u.updatedAt} u={u} onSaved={() => mutate()} />
            ))}
          </div>
        )}
      </Loadable>
    </div>
  );
}
