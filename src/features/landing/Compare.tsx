"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState, type KeyboardEvent } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { PlayButton } from "@/design/audio";
import { useSpeech } from "@/lib/speech";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { COMPARISONS, type Comparison } from "@/content/library";

const WORD_SIZE: Record<AccentId, string> = {
  au: "text-[clamp(34px,4.6vw,62px)]",
  uk: "text-[clamp(40px,5.4vw,74px)]",
  us: "text-[clamp(46px,6.4vw,88px)]",
};

function MorphWord({ word, id }: { word: string; id: AccentId }) {
  const reduce = useReducedMotion();
  return (
    <span className={`voice relative block h-[1.15em] overflow-hidden leading-[1.1] ${WORD_SIZE[id]}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={word} className="absolute inset-x-0 top-0 block whitespace-nowrap" aria-hidden="true">
          {[...word].map((ch, i) => (
            <motion.span
              key={i}
              className="inline-block"
              initial={reduce ? { opacity: 0 } : { y: "105%", rotate: 6, opacity: 0 }}
              animate={{ y: 0, rotate: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { y: "-105%", opacity: 0, transition: { duration: 0.18, delay: i * 0.012 } }}
              transition={{ type: "spring", stiffness: 520, damping: 30, delay: 0.08 + i * 0.022 }}
            >
              {ch === " " ? " " : ch}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only">{word}</span>
    </span>
  );
}

function Band({ id, c }: { id: AccentId; c: Comparison }) {
  const A = ACCENTS[id];
  const word = c[id];
  const p = useSpeech(c.say[id], id);
  const shared = ACCENT_ORDER.filter((o) => o !== id && c[o].toLowerCase() === word.toLowerCase());
  return (
    <div data-accent={id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-[28px] bg-accent-tint px-5 py-4 sm:grid-cols-[150px_1fr_auto] sm:px-6 sm:py-5">
      <div className="col-span-2 flex items-center gap-2.5 sm:col-span-1">
        <AccentBadge id={id} size={34} />
        <span className="text-sm font-semibold">{A.name}</span>
        {shared.length > 0 && (
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-mute sm:hidden">Same as {shared.map((s) => ACCENTS[s].name).join(" & ")}</span>
        )}
      </div>
      <div className="min-w-0">
        <MorphWord word={word} id={id} />
        <p className="mt-1 truncate text-sm text-night/70">
          “{c.say[id]}”
          {shared.length > 0 && <span className="ml-2 hidden rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-mute sm:inline">Same as {shared.map((s) => ACCENTS[s].name).join(" & ")}</span>}
        </p>
      </div>
      <PlayButton label={`“${word}” in ${A.long}`} playing={p.playing} onClick={p.toggle} size={52} />
    </div>
  );
}

export function Compare() {
  const [i, setI] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const c = COMPARISONS[i];
  const onKey = (e: KeyboardEvent) => {
    const d = ["ArrowDown", "ArrowRight"].includes(e.key) ? 1 : ["ArrowUp", "ArrowLeft"].includes(e.key) ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + COMPARISONS.length) % COMPARISONS.length;
    setI(n);
    tabs.current[n]?.focus();
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
      <div>
        <div role="tablist" aria-label="Ideas" aria-orientation="vertical" onKeyDown={onKey} className="no-scrollbar -mx-[clamp(16px,4vw,48px)] flex gap-2 overflow-x-auto px-[clamp(16px,4vw,48px)] pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
          {COMPARISONS.map((x, n) => {
            const on = n === i;
            return (
              <button
                key={x.id}
                ref={(el) => {
                  tabs.current[n] = el;
                }}
                role="tab"
                type="button"
                id={`cmp-tab-${x.id}`}
                aria-selected={on}
                aria-controls="cmp-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => setI(n)}
                className={`relative min-h-11 shrink-0 rounded-full px-4 text-left text-[15px] font-medium whitespace-nowrap transition-colors lg:rounded-2xl lg:py-2.5 ${on ? "text-white" : "bg-white text-night ring-1 ring-night/10 hover:ring-night/25 lg:bg-transparent lg:ring-0 lg:hover:bg-night/[0.05]"}`}
              >
                {on && <motion.span layoutId="cmp-pill" className="absolute inset-0 rounded-full bg-night lg:rounded-2xl" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                <span className="relative">{x.idea}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setI((n) => (n + 1 + Math.floor(Math.random() * (COMPARISONS.length - 1))) % COMPARISONS.length)}
          className="mt-3 hidden min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-mute hover:bg-night/[0.05] hover:text-night lg:inline-flex"
        >
          <Icon name="shuffle" size={18} /> Surprise me
        </button>
      </div>
      <div id="cmp-panel" role="tabpanel" aria-labelledby={`cmp-tab-${c.id}`} className="flex flex-col gap-3">
        {ACCENT_ORDER.map((id) => (
          <Band key={id} id={id} c={c} />
        ))}
        <motion.p key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-start gap-3 rounded-[22px] bg-white px-5 py-4 text-[15px] leading-relaxed text-night/80 ring-1 ring-night/[0.06]">
          <Icon name="info" size={20} className="mt-0.5 text-aura" />
          <span>{c.note}</span>
        </motion.p>
      </div>
    </div>
  );
}
