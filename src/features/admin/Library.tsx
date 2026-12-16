"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ACCENT_ORDER, ACCENTS } from "@/design/accents";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Button, Chip, Tag } from "@/design/ui";
import { ITEM_TYPES, type ItemType } from "@/content/schemas";
import { useApi, useDebounced } from "@/lib/api";
import { ago } from "../app/AppShell";
import { LoadError } from "../app/Loadable";
import { AdminTitle, Pager } from "./AdminShell";
import type { ItemList } from "./types";

export const TYPE_LABEL: Record<ItemType, string> = { word: "Words", phrase: "Expressions", sound: "Sounds", clip: "Clips", scenario: "Scenarios", grammar: "Grammar", comparison: "Comparisons" };
export const TYPE_ONE: Record<ItemType, string> = { word: "word", phrase: "expression", sound: "sound", clip: "listening clip", scenario: "conversation scenario", grammar: "grammar pattern", comparison: "comparison" };

export function Library() {
  const router = useRouter();
  const [type, setType] = useState<ItemType | "">("");
  const [accent, setAccent] = useState("");
  const [status, setStatus] = useState<"all" | "published" | "draft">("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const params = new URLSearchParams({ status, page: String(page), ...(type ? { type } : {}), ...(accent ? { accent } : {}), ...(dq ? { q: dq } : {}) });
  const { data, error, mutate, isLoading } = useApi<ItemList>(`/api/admin/items?${params}`, { keepPreviousData: true });
  const reset = (fn: () => void) => {
    fn();
    setPage(1);
  };
  return (
    <div>
      <AdminTitle title="Library" sub="Every word, expression, sound, clip, scenario and grammar pattern learners meet. Lessons point at these, so edits show up everywhere they're used.">
        <label className="sr-only" htmlFor="new-type">
          New item type
        </label>
        <select
          id="new-type"
          defaultValue=""
          onChange={(e) => e.target.value && router.push(`/admin/content/new?type=${e.target.value}`)}
          className="min-h-11 rounded-full bg-night px-4 text-[15px] font-semibold text-white"
        >
          <option value="" disabled>
            New item…
          </option>
          {ITEM_TYPES.map((t) => (
            <option key={t} value={t}>
              New {TYPE_ONE[t]}
            </option>
          ))}
        </select>
      </AdminTitle>

      <div role="group" aria-label="Type" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Chip on={!type} aria-pressed={!type} onClick={() => reset(() => setType(""))}>
          All
        </Chip>
        {ITEM_TYPES.map((t) => (
          <Chip key={t} on={type === t} aria-pressed={type === t} onClick={() => reset(() => setType(t))} className="shrink-0">
            {TYPE_LABEL[t]} {data?.counts[t] != null && <span className="tabular opacity-60">{data.counts[t]}</span>}
          </Chip>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search the library</span>
          <Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-mute" />
          <input
            type="search"
            value={q}
            onChange={(e) => reset(() => setQ(e.target.value))}
            placeholder="Search titles and ids"
            className="min-h-11 w-full rounded-full bg-white pr-4 pl-11 text-[15px] ring-1 ring-night/10 outline-none focus:ring-2 focus:ring-night"
          />
        </label>
        <select aria-label="Accent" value={accent} onChange={(e) => reset(() => setAccent(e.target.value))} className="min-h-11 rounded-full bg-white px-4 text-[15px] ring-1 ring-night/10">
          <option value="">All accents</option>
          {ACCENT_ORDER.map((a) => (
            <option key={a} value={a}>
              {ACCENTS[a].long}
            </option>
          ))}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => reset(() => setStatus(e.target.value as typeof status))} className="min-h-11 rounded-full bg-white px-4 text-[15px] ring-1 ring-night/10">
          <option value="all">Published and drafts</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </select>
      </div>

      {error && !data ? (
        <div className="mt-6">
          <LoadError error={error} retry={() => mutate()} compact />
        </div>
      ) : (
        <div className={`mt-5 overflow-x-auto rounded-[24px] bg-white ring-1 ring-night/[0.06] ${isLoading ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[720px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-night/10 text-mute">
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Accent</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Updated</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((it) => (
                <tr key={it.id} className="border-b border-night/[0.05] last:border-0 hover:bg-night/[0.02]">
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/content/${encodeURIComponent(it.id)}`} className="font-semibold hover:underline">
                      {it.title}
                    </Link>
                    <span className="block font-mono text-[12px] text-mute">{it.id}</span>
                  </td>
                  <td className="px-4 py-2.5">{TYPE_ONE[it.type as ItemType]}</td>
                  <td className="px-4 py-2.5">
                    {it.accent ? (
                      <span className="inline-flex items-center gap-1.5">
                        <AccentBadge id={it.accent} size={18} /> {ACCENTS[it.accent].name}
                      </span>
                    ) : (
                      <span className="text-mute">All three</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="flex flex-wrap gap-1.5">
                      <Tag tone={it.published ? "good" : "mist"}>{it.published ? "Published" : "Draft"}</Tag>
                      {it.plus && (
                        <Tag tone="aura" icon="crown">
                          Plus
                        </Tag>
                      )}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right text-mute">{ago(it.updatedAt)}</td>
                </tr>
              ))}
              {data && data.items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-mute">
                    Nothing matches.{" "}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        reset(() => {
                          setType("");
                          setAccent("");
                          setStatus("all");
                          setQ("");
                        })
                      }
                    >
                      Clear filters
                    </Button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {data && (
        <div className="flex items-center justify-between">
          <p className="mt-4 text-sm text-mute">{data.total.toLocaleString("en-IN")} items</p>
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </div>
      )}
    </div>
  );
}
