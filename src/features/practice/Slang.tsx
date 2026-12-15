"use client";

import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { ACCENTS } from "@/design/accents";
import { ClipPlayer } from "@/design/audio";
import { Icon } from "@/design/icons";
import { toast } from "@/design/overlay";
import { Button, ButtonLink, Chip, Tag } from "@/design/ui";
import { EXPRESSIONS, type Formality } from "@/mock/content";
import { toggleSaved, useProto } from "@/prototype/store";
import { useAppAccent } from "../app/accent";
import { PracticeHeader } from "./common";

const LEVELS: Formality[] = ["slang", "casual", "everyday", "work"];
const LABEL: Record<Formality, string> = { slang: "Slang", casual: "Casual", everyday: "Everyday", work: "Work-safe" };

export function FormalityMeter({ value }: { value: Formality }) {
  const n = LEVELS.indexOf(value);
  return (
    <div role="img" aria-label={`Formality: ${LABEL[value]}`}>
      <div className="grid grid-cols-4 gap-1.5">
        {LEVELS.map((l, k) => (
          <motion.span key={l} className={`h-2.5 rounded-full ${k <= n ? "bg-accent" : "bg-night/10"}`} initial={false} animate={{ scaleX: 1 }} />
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-4 gap-1.5 text-[12px] font-semibold">
        {LEVELS.map((l, k) => (
          <span key={l} className={k === n ? "text-night" : "text-faint"}>
            {LABEL[l]}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Slang() {
  const accent = useAppAccent();
  const params = useSearchParams();
  const s = useProto();
  const [level, setLevel] = useState<Formality | "all">("all");
  const list = EXPRESSIONS.filter((e) => e.accent === accent && (level === "all" || e.formality === level));
  const [id, setId] = useState<string | null>(params.get("e"));
  useEffect(() => {
    const cur = EXPRESSIONS.find((e) => e.id === id);
    if (!cur || cur.accent !== accent) setId(EXPRESSIONS.find((e) => e.accent === accent)!.id);
  }, [accent, id]);
  const e = EXPRESSIONS.find((x) => x.id === id && x.accent === accent) ?? list[0];
  const saved = e ? s.saved.includes(e.id) : false;

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <PracticeHeader title="Slang & expressions" sub="What people actually say, how casual it is, and when it might land badly." icon="quote" />
      <div role="group" aria-label="Formality" className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
        <Chip on={level === "all"} aria-pressed={level === "all"} onClick={() => setLevel("all")}>
          All
        </Chip>
        {LEVELS.map((l) => (
          <Chip key={l} on={level === l} aria-pressed={level === l} onClick={() => setLevel(l)} className="shrink-0">
            {LABEL[l]}
          </Chip>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {list.length === 0 ? (
          <div className="rounded-[28px] border-2 border-dashed border-night/12 p-8 text-center">
            <p className="font-semibold">No {LABEL[level as Formality].toLowerCase()} expressions here yet.</p>
            <p className="mt-1 text-mute">Try another level or accent.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-2 self-start sm:grid-cols-2 lg:grid-cols-1" aria-label="Expressions">
            {list.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => setId(x.id)}
                  aria-current={x.id === e?.id ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-[20px] px-4 py-3 text-left transition ${x.id === e?.id ? "bg-accent text-on-accent" : "bg-white ring-1 ring-night/[0.06] hover:ring-night/20"}`}
                >
                  <span className="voice flex-1 text-[22px] leading-tight">{x.text}</span>
                  <span className={`text-[12px] font-semibold ${x.id === e?.id ? "opacity-80" : "text-mute"}`}>{LABEL[x.formality]}</span>
                  {s.saved.includes(x.id) && <Icon name="bookmark" size={16} filled className="[&_path]:fill-current" />}
                </button>
              </li>
            ))}
          </ul>
        )}
        <AnimatePresence mode="wait">
          {e && (
            <motion.article key={e.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-5 rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-8 lg:sticky lg:top-28 lg:self-start" aria-labelledby="exp-title">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Tag tone="soft">{ACCENTS[accent].long}</Tag>
                  <h2 id="exp-title" className="voice mt-3 text-[clamp(36px,4.6vw,56px)] leading-[1.02]">
                    {e.text}
                  </h2>
                </div>
              </div>
              <ClipPlayer text={e.text} />
              <div>
                <p className="text-sm font-semibold text-mute">Means</p>
                <p className="text-xl font-semibold">{e.meaning}</p>
              </div>
              <FormalityMeter value={e.formality} />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-paper p-4">
                  <p className="text-sm font-semibold text-mute">When to use it</p>
                  <p className="mt-1 text-[15px]">{e.when}</p>
                </div>
                <div className="rounded-2xl bg-paper p-4">
                  <p className="text-sm font-semibold text-mute">Example</p>
                  <p className="mt-1 text-[15px]">“{e.example}”</p>
                </div>
              </div>
              {e.careful && (
                <div className="flex gap-3 rounded-2xl bg-warn-tint p-4 text-[15px] text-[#7a4900]">
                  <Icon name="info" size={20} className="mt-0.5 shrink-0" />
                  <p>
                    <span className="font-semibold">Careful: </span>
                    {e.careful}
                  </p>
                </div>
              )}
              {e.vibe && <p className="text-sm text-mute">Heard most from: {e.vibe}</p>}
              <div className="flex flex-wrap gap-3">
                <Button
                  variant={saved ? "soft" : "accent"}
                  icon="bookmark"
                  aria-pressed={saved}
                  onClick={() => {
                    toggleSaved(e.id);
                    toast(saved ? "Removed from saved words" : "Saved to your words", { icon: "bookmark" });
                  }}
                >
                  {saved ? "Saved" : "Save"}
                </Button>
                <ButtonLink href="/practice/speaking" variant="light" icon="mic">
                  Practise saying it
                </ButtonLink>
              </div>
            </motion.article>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
