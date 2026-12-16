"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { SayButton } from "@/design/audio";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { ButtonLink, Chip } from "@/design/ui";
import { KineticText } from "@/design/kinetic";
import { useApi } from "@/lib/api";
import { useSaved } from "@/lib/session";
import type { SavedEntry } from "@/lib/types";
import { Loadable } from "../app/Loadable";

type Saved = { id: string; accent: AccentId; text: string; meaning: string; example?: string; ipa?: string; kind: string };

const KIND_LABEL: Record<string, string> = { word: "Word", phrase: "Expression", sound: "Sound", grammar: "Grammar", clip: "Clip", scenario: "Conversation", comparison: "Comparison" };

/** A saved item, whatever its type, as one card. */
function resolve(e: SavedEntry): Saved {
  const it = e.item as Record<string, unknown>;
  const str = (k: string) => (typeof it[k] === "string" ? (it[k] as string) : undefined);
  return {
    id: e.id,
    accent: (e.accent ?? "uk") as AccentId,
    text: str("word") ?? str("text") ?? str("title") ?? e.id,
    meaning: str("meaning") ?? str("tip") ?? str("setting") ?? "",
    example: str("example"),
    ipa: str("ipa"),
    kind: KIND_LABEL[e.type] ?? "Saved",
  };
}

export function Words() {
  const { data, error, mutate } = useApi<{ saved: SavedEntry[] }>("/api/saved");
  return (
    <Loadable data={data} error={error} retry={() => mutate()}>
      {(d) => <WordsPage entries={d.saved} />}
    </Loadable>
  );
}

function WordsPage({ entries }: { entries: SavedEntry[] }) {
  const { toggle } = useSaved();
  const [q, setQ] = useState("");
  const [accent, setAccent] = useState<AccentId | "all">("all");
  // Removed items stay on screen with an undo until you leave the page.
  const [removed, setRemoved] = useState<Saved[]>([]);
  const live = useMemo(() => entries.map(resolve), [entries]);
  const ids = useMemo(() => live.map((x) => x.id), [live]);

  const items = useMemo(() => {
    const all = [...live, ...removed.filter((r) => !ids.includes(r.id))];
    return all.filter((it) => (accent === "all" || it.accent === accent) && (!q || `${it.text} ${it.meaning}`.toLowerCase().includes(q.toLowerCase())));
  }, [live, ids, removed, accent, q]);

  const count = (a: AccentId | "all") => live.filter((x) => a === "all" || x.accent === a).length;
  const total = count("all");

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <KineticText as="h1" trigger="mount" pace="title" text="Saved words" className="display text-[clamp(36px,8.5vw,80px)]" />
          <p className="mt-2 max-w-[52ch] text-[17px] text-night/75">
            {total ? `${total} saved. Tap the bookmark on any word, expression or phrase to add it here.` : "Your own little phrasebook."}
          </p>
        </div>
        {total > 0 && (
          <ButtonLink href="/practice/vocabulary" variant="primary" icon="cards">
            Practise these
          </ButtonLink>
        )}
      </div>

      {total === 0 && removed.length === 0 ? (
        <div className="mt-10 flex flex-col items-center gap-4 rounded-[36px] bg-white px-6 py-14 text-center ring-1 ring-night/[0.06]">
          <Mascot size={110} mood="wow" />
          <h2 className="display-tight text-[32px]">No saved words yet</h2>
          <p className="max-w-[44ch] text-night/75">
            When something sounds useful, tap <Icon name="bookmark" size={16} className="inline align-[-2px]" /> to keep it. Flashcards and slang are good places to start.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <ButtonLink href="/practice/vocabulary" variant="primary" icon="cards">
              Open flashcards
            </ButtonLink>
            <ButtonLink href="/practice/slang" variant="soft" icon="quote">
              Browse slang
            </ButtonLink>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <label className="relative block w-full md:max-w-[360px]">
              <span className="sr-only">Search saved words</span>
              <Icon name="search" size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-mute" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search your words"
                className="min-h-12 w-full rounded-full bg-white pr-4 pl-12 text-base ring-2 ring-night/10 outline-none ring-inset focus:ring-night"
              />
            </label>
            <div role="group" aria-label="Filter by accent" className="flex flex-wrap gap-2">
              <Chip on={accent === "all"} aria-pressed={accent === "all"} onClick={() => setAccent("all")}>
                All <span className="tabular opacity-60">{count("all")}</span>
              </Chip>
              {ACCENT_ORDER.map((a) => (
                <Chip key={a} on={accent === a} aria-pressed={accent === a} onClick={() => setAccent(a)}>
                  {ACCENTS[a].name} <span className="tabular opacity-60">{count(a)}</span>
                </Chip>
              ))}
            </div>
          </div>

          {items.length === 0 ? (
            <p className="mt-8 rounded-[24px] bg-white p-6 text-center text-mute ring-1 ring-night/[0.06]">
              Nothing matches{q ? ` "${q}"` : ""}.{" "}
              <button type="button" className="font-semibold text-night underline underline-offset-2" onClick={() => {
                  setQ("");
                  setAccent("all");
                }}>
                Clear filters
              </button>
            </p>
          ) : (
            <motion.ul layout className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence initial={false}>
                {items.map((it) => {
                  const gone = !ids.includes(it.id);
                  return (
                    <motion.li
                      layout
                      key={it.id}
                      data-accent={it.accent}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      className={`flex flex-col gap-3 rounded-[28px] p-5 ring-1 transition ${gone ? "border-2 border-dashed border-night/15 bg-paper ring-0" : "bg-white ring-night/[0.06]"}`}
                    >
                      <div className="flex items-start gap-3">
                        <SayButton text={it.text} accent={it.accent} />
                        <div className="min-w-0 flex-1">
                          <p className={`voice text-[26px] leading-tight ${gone ? "opacity-40" : ""}`}>{it.text}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] font-semibold text-mute">
                            <AccentBadge id={it.accent} size={16} /> {ACCENTS[it.accent].name} · {it.kind}
                          </p>
                        </div>
                        {gone ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await toggle(it.id, true);
                              setRemoved((r) => r.filter((x) => x.id !== it.id));
                            }}
                            className="inline-flex min-h-10 items-center gap-1 rounded-full bg-night px-3.5 text-[14px] font-semibold text-white"
                          >
                            <Icon name="replay" size={15} /> Undo
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Remove ${it.text} from saved`}
                            onClick={() => {
                              setRemoved((r) => [...r, it]);
                              toggle(it.id, false);
                            }}
                            className="inline-flex size-10 items-center justify-center rounded-full text-accent-deep hover:bg-accent-tint"
                          >
                            <Icon name="bookmark" size={20} filled />
                          </button>
                        )}
                      </div>
                      {gone ? (
                        <p className="text-[14px] text-mute">Removed from your saved words.</p>
                      ) : (
                        <>
                          <p className="text-[16px]">{it.meaning}</p>
                          {it.example && <p className="rounded-2xl bg-accent-tint px-4 py-3 text-[15px] text-accent-deep">“{it.example}”</p>}
                        </>
                      )}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </motion.ul>
          )}
          <p className="mt-6 text-[14px] text-mute">
            Saved to your account, on every device.{" "}
            <Link href="/revision" className="font-semibold underline underline-offset-2">
              See words you found tricky
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
