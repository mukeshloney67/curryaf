"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { PlayButton } from "@/design/audio";
import { useSpeech } from "@/lib/speech";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Button, ButtonLink } from "@/design/ui";
import { PRONUNCIATION, type PronItem } from "@/content/library";

function Say({ item, id }: { item: PronItem; id: AccentId }) {
  const p = useSpeech(item.word, id);
  const pr = item[id];
  return (
    <div data-accent={id} className="flex items-center gap-3 rounded-[20px] bg-accent-tint p-3 pr-4">
      <PlayButton label={`“${item.word}” in ${ACCENTS[id].long}`} playing={p.playing} onClick={p.toggle} size={44} />
      <div className="min-w-0">
        <p className="text-[17px] font-semibold">
          {pr.respell.split("-").map((s, i, all) => (
            <span key={i} className={s === s.toUpperCase() && /[A-Z]/.test(s) ? "text-accent-deep" : ""}>
              {s}
              {i < all.length - 1 ? "-" : ""}
            </span>
          ))}
        </p>
        <p className="truncate text-[13px] text-mute">{pr.ipa}</p>
      </div>
    </div>
  );
}

/** Same word, three pronunciations. Respellings put the stressed syllable in capitals. */
export function SoundTable() {
  return (
    <div className="overflow-hidden rounded-[28px] bg-white ring-1 ring-night/[0.06]">
      <div className="hidden grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,1fr))] gap-3 border-b border-line px-6 py-4 text-sm font-semibold text-mute lg:grid">
        <span>Word</span>
        {ACCENT_ORDER.map((id) => (
          <span key={id} className="flex items-center gap-2">
            <AccentBadge id={id} size={26} /> {ACCENTS[id].name}
          </span>
        ))}
      </div>
      <ul>
        {PRONUNCIATION.map((it) => (
          <li key={it.id} className="grid grid-cols-1 gap-3 border-b border-line px-5 py-5 last:border-0 sm:px-6 lg:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,1fr))] lg:items-center">
            <div>
              <p className="display-tight text-[28px]">{it.word}</p>
              <p className="text-sm text-mute">{it.focus}</p>
            </div>
            {ACCENT_ORDER.map((id) => (
              <div key={id}>
                <p className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-mute lg:hidden">
                  <AccentBadge id={id} size={20} /> {ACCENTS[id].name}
                </p>
                <Say item={it} id={id} />
              </div>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Which one should I learn? ─────────────────────────────────────────── */

const QUIZ: { q: string; options: { label: string; pts: Partial<Record<AccentId, number>> }[] }[] = [
  {
    q: "Where are you headed, or hoping to go?",
    options: [
      { label: "The UK", pts: { uk: 3 } },
      { label: "The US or Canada", pts: { us: 3 } },
      { label: "Australia or New Zealand", pts: { au: 3 } },
      { label: "Nowhere yet, just curious", pts: {} },
    ],
  },
  {
    q: "What do you watch or listen to most?",
    options: [
      { label: "British shows, football, UK creators", pts: { uk: 2 } },
      { label: "Hollywood, US podcasts, American creators", pts: { us: 2 } },
      { label: "Aussie YouTubers, sport, reality TV", pts: { au: 2 } },
      { label: "A bit of everything", pts: { uk: 1, us: 1, au: 1 } },
    ],
  },
  {
    q: "What's the main goal?",
    options: [
      { label: "Study abroad", pts: { uk: 1, au: 1 } },
      { label: "Work or interviews", pts: { us: 1, uk: 1 } },
      { label: "Make friends and fit in", pts: { au: 1, us: 1 } },
      { label: "Sound more confident in general", pts: {} },
    ],
  },
];

export function AccentQuiz() {
  const [step, setStep] = useState(0);
  const [score, setScore] = useState<Record<AccentId, number>>({ au: 0, uk: 0, us: 0 });
  const done = step >= QUIZ.length;
  const ranked = [...ACCENT_ORDER].sort((a, b) => score[b] - score[a]);
  const top = ranked[0];
  const tie = score[ranked[0]] === score[ranked[1]];
  const answer = (pts: Partial<Record<AccentId, number>>) => {
    setScore((s) => ({ au: s.au + (pts.au ?? 0), uk: s.uk + (pts.uk ?? 0), us: s.us + (pts.us ?? 0) }));
    setStep((n) => n + 1);
  };
  const reset = () => {
    setStep(0);
    setScore({ au: 0, uk: 0, us: 0 });
  };

  return (
    <div data-accent={done && !tie ? top : "all"} className="overflow-hidden rounded-[32px] bg-accent-tint p-6 transition-colors duration-500 sm:p-10">
      <AnimatePresence mode="wait" initial={false}>
        {!done ? (
          <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
            <div className="mb-6 flex items-center gap-3">
              {QUIZ.map((_, i) => (
                <span key={i} className={`h-2 flex-1 rounded-full ${i <= step ? "bg-night" : "bg-night/10"}`} />
              ))}
              <span className="text-sm font-semibold text-mute">
                {step + 1} of {QUIZ.length}
              </span>
            </div>
            <fieldset>
              <legend className="display-tight mb-5 text-[clamp(26px,3.4vw,40px)]">{QUIZ[step].q}</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {QUIZ[step].options.map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    onClick={() => answer(o.pts)}
                    className="flex min-h-16 items-center justify-between gap-3 rounded-[20px] bg-white px-5 text-left text-[16px] font-semibold ring-2 ring-transparent transition hover:-translate-y-0.5 hover:ring-night/20 active:translate-y-0"
                  >
                    {o.label}
                    <Icon name="arrowRight" size={18} className="shrink-0 text-mute" />
                  </button>
                ))}
              </div>
            </fieldset>
          </motion.div>
        ) : (
          <motion.div key="result" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 26 }} className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            {tie ? (
              <div className="flex -space-x-6">
                {ACCENT_ORDER.map((id) => (
                  <Mascot key={id} accent={id} mood="grin" size={96} />
                ))}
              </div>
            ) : (
              <Mascot accent={top} mood="grin" size={140} bob />
            )}
            <div className="flex-1">
              <p className="text-sm font-semibold text-mute">Our suggestion</p>
              <p className="display-tight mt-1 text-[clamp(30px,4vw,48px)]">{tie ? "Try all three" : `Start with ${ACCENTS[top].long}`}</p>
              <p className="mt-2 max-w-[48ch] text-[16px] leading-relaxed text-night/75">
                {tie ? "No clear favourite, which is great. Sample a lesson in each and keep the one that feels like you. You can switch any time." : `Based on your answers. You can add the other two whenever you like, and your streak and Aura carry across.`}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <ButtonLink href={tie ? "/join" : `/join?accent=${top}`} variant={tie ? "primary" : "accent"} size="lg">
                  {tie ? "Start learning free" : `Learn ${ACCENTS[top].name} English`}
                </ButtonLink>
                <Button variant="ghost" size="lg" icon="refresh" onClick={reset}>
                  Start over
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
