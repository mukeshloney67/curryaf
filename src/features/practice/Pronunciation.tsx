"use client";

import { motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { PlayButton } from "@/design/audio";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Chip } from "@/design/ui";
import type { PronItem } from "@/content/library";
import { useContent } from "@/lib/session";
import { useSpeech } from "@/lib/speech";
import { useAppAccent } from "../app/accent";
import { PracticeHeader } from "./common";
import { SpeakPanel } from "./SpeakPanel";

function Syllables({ item, id, big }: { item: PronItem; id: AccentId; big?: boolean }) {
  const p = item[id];
  const play = useSpeech(item.word, id, 0.85);
  const active = play.playing ? Math.min(p.syllables.length - 1, Math.floor(play.progress * p.syllables.length)) : -1;
  return (
    <div data-accent={id} className={`flex flex-col gap-4 rounded-[28px] p-5 ${big ? "bg-accent-tint" : "bg-white ring-1 ring-night/[0.06]"}`}>
      <div className="flex items-center gap-3">
        <AccentBadge id={id} size={32} />
        <span className="font-semibold">{ACCENTS[id].long}</span>
        <span className="ml-auto">
          <PlayButton label={`“${item.word}” in ${ACCENTS[id].long}`} playing={play.playing} onClick={play.toggle} size={44} />
        </span>
      </div>
      <div className="flex flex-wrap items-end gap-1.5" aria-label={`Syllables: ${p.syllables.join(" ")}, stress on “${p.syllables[p.stress]}”`}>
        {p.syllables.map((s, k) => {
          const stress = k === p.stress;
          return (
            <motion.span
              key={k}
              animate={{ y: active === k ? -6 : 0, scale: active === k ? 1.06 : 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 20 }}
              className={`inline-flex items-center justify-center rounded-2xl px-3 font-bold ${stress ? `bg-accent text-on-accent ${big ? "h-20 text-[40px]" : "h-16 text-[30px]"}` : `bg-white text-night/60 ring-1 ring-night/10 ${big ? "h-14 text-[28px]" : "h-12 text-[22px]"}`}`}
            >
              {s}
            </motion.span>
          );
        })}
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[17px] font-semibold">{p.respell}</span>
        <span className="text-sm text-mute">{p.ipa}</span>
      </div>
    </div>
  );
}

export function Pronunciation() {
  const accent = useAppAccent();
  const params = useSearchParams();
  const PRONUNCIATION = useContent().sounds;
  const [id, setId] = useState(() => PRONUNCIATION.find((p) => p.id === (params.get("item") ?? params.get("w")))?.id ?? PRONUNCIATION[0]?.id);
  const [compare, setCompare] = useState(true);
  const item = PRONUNCIATION.find((p) => p.id === id) ?? PRONUNCIATION[0];
  if (!item) return <p className="shell py-20 text-center text-mute">Pronunciation drills are on their way.</p>;
  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <PracticeHeader title="Pronunciation" sub="See where the stress lands, hear each accent, then try it yourself." icon="wave" />
      <div role="group" aria-label="Words" className="no-scrollbar -mx-[clamp(16px,4vw,48px)] mt-6 flex gap-2 overflow-x-auto px-[clamp(16px,4vw,48px)] pb-1">
        {PRONUNCIATION.map((p) => (
          <Chip key={p.id} on={p.id === id} aria-pressed={p.id === id} onClick={() => setId(p.id)} className="shrink-0">
            {p.word}
          </Chip>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-mute">{item.focus}</p>
              <h2 className="display text-[clamp(30px,4.4vw,60px)]">{item.word}</h2>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} className="size-5 accent-[var(--accent)]" />
              Compare accents
            </label>
          </div>
          <Syllables item={item} id={accent} big />
          {compare && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ACCENT_ORDER.filter((a) => a !== accent).map((a) => (
                <Syllables key={a} item={item} id={a} />
              ))}
            </div>
          )}
          <div className="flex items-start gap-3 rounded-[24px] bg-night p-5 text-white">
            <Icon name="info" size={22} className="mt-0.5 shrink-0 text-au" />
            <p className="text-[15px] leading-relaxed text-white/85">{item.tip}</p>
          </div>
        </div>
        <div className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-8 lg:sticky lg:top-28 lg:self-start">
          <p className="mb-4 text-center text-sm font-semibold text-mute">Your turn, in {ACCENTS[accent].long}</p>
          <SpeakPanel key={item.id + accent} text={item.word} accent={accent} size="lg" itemRef={item.id} skill="pronunciation" />
        </div>
      </div>
    </div>
  );
}
