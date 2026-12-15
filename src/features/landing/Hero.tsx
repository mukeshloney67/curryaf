"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useState, type ReactNode } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { ButtonLink } from "@/design/ui";
import { AccentSwitch } from "./AccentSwitch";
import { PhraseCard } from "./PhraseCard";

/* The accent picked in the hero follows the visitor down the landing page. */
const Ctx = createContext<{ accent: AccentId; setAccent: (a: AccentId) => void }>({ accent: "uk", setAccent: () => {} });
export const useLandingAccent = () => useContext(Ctx);

export function LandingAccent({ children }: { children: ReactNode }) {
  const [accent, setAccent] = useState<AccentId>("uk");
  return (
    <Ctx.Provider value={{ accent, setAccent }}>
      <div data-accent={accent}>{children}</div>
    </Ctx.Provider>
  );
}

const LINE_STYLE: Record<AccentId, React.CSSProperties> = {
  uk: { color: "var(--color-uk)", fontSize: "1.02em", letterSpacing: "-0.03em" },
  us: { color: "var(--color-us)", fontSize: "1.24em", letterSpacing: "-0.01em", lineHeight: 0.85 },
  au: { color: "var(--color-au)", fontSize: "0.84em", WebkitTextStroke: "0.045em #17132B", paintOrder: "stroke fill", textShadow: "0.05em 0.06em 0 #17132B" },
};

function Headline({ accent }: { accent: AccentId }) {
  const reduce = useReducedMotion();
  const words = ["Speak", "English"];
  return (
    <h1 id="hero-title" className="display text-[clamp(50px,7.4vw,112px)]" style={{ fontStretch: "112%" }}>
      <span className="sr-only">Speak English like a local.</span>
      <span aria-hidden="true" className="block">
        {words.map((w, i) => (
          <motion.span
            key={w}
            className="mr-[0.22em] inline-block"
            initial={reduce ? false : { opacity: 0, y: "0.35em", fontStretch: "50%" }}
            animate={{ opacity: 1, y: 0, fontStretch: "112%" }}
            transition={{ type: "spring", stiffness: 140, damping: 18, delay: 0.08 + i * 0.1 }}
          >
            {w}
          </motion.span>
        ))}
      </span>
      <span aria-hidden="true" className="relative block h-[1.08em]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={accent}
            className={`voice absolute top-0 left-0 block whitespace-nowrap ${accent === "au" ? "pt-[0.1em]" : ""}`}
            data-accent={accent}
            style={LINE_STYLE[accent]}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: "0.45em", rotate: -3, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, rotate: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: "-0.3em", filter: "blur(6px)" }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
          >
            like a local.
          </motion.span>
        </AnimatePresence>
      </span>
    </h1>
  );
}

/** Deck positions: the chosen postcard comes to the front, the others fan out behind. */
const SLOT = [
  { x: 0, y: 0, rotate: -1.5, scale: 1, zIndex: 3 },
  { x: 26, y: -22, rotate: 4, scale: 0.95, zIndex: 2 },
  { x: 48, y: -40, rotate: 8.5, scale: 0.9, zIndex: 1 },
];

function Deck({ accent }: { accent: AccentId }) {
  const reduce = useReducedMotion();
  const order = [accent, ...ACCENT_ORDER.filter((a) => a !== accent)];
  return (
    <div className="relative mx-auto h-[540px] w-full max-w-[520px] pt-10 sm:h-[600px] lg:mr-[48px]">
      {ACCENT_ORDER.map((a, i) => {
        const pos = order.indexOf(a);
        const s = SLOT[pos];
        return (
          <motion.div
            key={a}
            className="absolute inset-x-0 top-10 bottom-0"
            style={{ zIndex: s.zIndex }}
            initial={reduce ? false : { y: 160, rotate: 10 + i * 4, opacity: 0 }}
            animate={{ x: s.x, y: s.y, rotate: s.rotate, scale: s.scale, opacity: pos === 0 ? 1 : 0.92 }}
            transition={{ type: "spring", stiffness: 200, damping: 24, delay: reduce ? 0 : 0.35 + (2 - pos) * 0.08 }}
            aria-hidden={pos !== 0}
            inert={pos !== 0}
          >
            <PhraseCard id={a} active={pos === 0} />
          </motion.div>
        );
      })}
    </div>
  );
}

export function Hero() {
  const { accent, setAccent } = useLandingAccent();
  const A = ACCENTS[accent];
  return (
    <section aria-labelledby="hero-title" className="grain relative -mt-[68px] overflow-hidden bg-accent-tint pt-[68px] transition-colors duration-700 lg:-mt-[76px] lg:pt-[76px]">
      <div className="grid grid-cols-1 shell-wide items-center gap-x-6 gap-y-4 pt-8 pb-16 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:pt-12 lg:pb-24">
        <div className="flex flex-col">
          <Headline accent={accent} />
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5 }}
            className="mt-6 max-w-[40ch] text-[17px] leading-relaxed text-night/80 sm:text-[19px]"
          >
            Practise speaking, listening and real-world slang in Australian, British or American English. Ten minutes a day, with feedback on how you actually sound.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.5 }} className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href={`/join?accent=${accent}`} size="xl" iconRight="arrowRight">
              Start learning free
            </ButtonLink>
            <ButtonLink href="/demo" size="xl" variant="light">
              Try a 2-minute lesson
            </ButtonLink>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, duration: 0.5 }} className="mt-10 flex flex-col gap-3">
            <p className="text-[15px] font-semibold" id="which-local">
              Which local? <span className="font-normal text-mute">Tap one and listen.</span>
            </p>
            <AccentSwitch value={accent} onChange={setAccent} label="Which local? Choose an accent" id="hero-switch" />
            <p className="sr-only" aria-live="polite">
              {A.long} selected.
            </p>
          </motion.div>
        </div>
        <Deck accent={accent} />
      </div>
    </section>
  );
}
