"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { PlayButton, usePlayback } from "@/design/audio";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { ButtonLink, Chip } from "@/design/ui";
import { EXPRESSIONS, WORDS } from "@/mock/content";
import { toggleSaved, useProto } from "@/prototype/store";
import { KineticText } from "@/design/kinetic";

type Saved = { id: string; accent: AccentId; text: string; meaning: string; example?: string; ipa?: string; kind: "Word" | "Expression" | "Phrase of the day" };

/** Saved ids can point at a word, an expression, or an accent's phrase of the day. */
function resolve(id: string): Saved | null {
  const w = WORDS.find((x) => x.id === id);
  if (w) return { id, accent: w.accent, text: w.word, meaning: w.meaning, example: w.example, ipa: w.ipa, kind: "Word" };
  const e = EXPRESSIONS.find((x) => x.id === id);
  if (e) return { id, accent: e.accent, text: e.text, meaning: e.meaning, example: e.example, kind: "Expression" };
  if (id.startsWith("phrase-")) {
    const a = id.slice(7) as AccentId;
    const A = ACCENTS[a];
    if (A) return { id, accent: a, text: A.sample.text, meaning: A.sample.meaning, ipa: A.sample.ipa, kind: "Phrase of the day" };
  }
  return null;
}

function Play({ text }: { text: string }) {
  const p = usePlayback(1300);
  return <PlayButton label={text} playing={p.playing} onClick={p.toggle} size={44} variant="soft" />;
}

export function Words() {
  const s = useProto();
  const [q, setQ] = useState("");
  const [accent, setAccent] = useState<AccentId | "all">("all");
  // Removed items stay on screen with an undo until you leave the page.
  const [removed, setRemoved] = useState<Saved[]>([]);
  const ids = useMemo(() => (s.sim.empty ? [] : s.saved), [s.sim.empty, s.saved]);

  const items = useMemo(() => {
    const live = ids.map(resolve).filter(Boolean) as Saved[];
    const all = [...live, ...removed.filter((r) => !ids.includes(r.id))];
    return all.filter((it) => (accent === "all" || it.accent === accent) && (!q || `${it.text} ${it.meaning}`.toLowerCase().includes(q.toLowerCase())));
  }, [ids, removed, accent, q]);

  const count = (a: AccentId | "all") => ids.map(resolve).filter((x) => x && (a === "all" || x.accent === a)).length;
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
                        <Play text={it.text} />
                        <div className="min-w-0 flex-1">
                          <p className={`voice text-[26px] leading-tight ${gone ? "opacity-40" : ""}`}>{it.text}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] font-semibold text-mute">
                            <AccentBadge id={it.accent} size={16} /> {ACCENTS[it.accent].name} · {it.kind}
                          </p>
                        </div>
                        {gone ? (
                          <button
                            type="button"
                            onClick={() => {
                              toggleSaved(it.id);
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
                              toggleSaved(it.id);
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
            Saved in this browser only, for the prototype.{" "}
            <Link href="/revision" className="font-semibold underline underline-offset-2">
              See words you found tricky
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
