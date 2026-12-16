"use client";

import { AnimatePresence, motion } from "motion/react";
import { LiveWave } from "@/design/audio";
import { useMic } from "@/lib/speech";
import { Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { ButtonLink } from "@/design/ui";
import { RollingWord, type RollWord } from "@/design/kinetic";

/* Lighter inks so each accent stays readable on the night background. */
const GREETINGS: RollWord[] = [
  { text: "something", className: "voice text-white" },
  { text: "G'day", accent: "au", className: "voice", style: { color: "#FFBE0B" } },
  { text: "Alright?", accent: "uk", className: "voice", style: { color: "#FF7A6E" } },
  { text: "What's up?", accent: "us", className: "voice uppercase", style: { color: "#8EA2FF", fontSize: "1.15em", lineHeight: 0.9 } },
];
import { useLandingAccent } from "./Hero";

/** "Go on, say something." A mic you can actually press, then the sign-up. */
export function FinalCta() {
  const { accent } = useLandingAccent();
  const rec = useMic({ accent, maxMs: 4000 });
  const said = rec.state === "done" || rec.state === "error";
  return (
    <section aria-labelledby="final-cta" className="grain relative overflow-hidden bg-night text-white">
      <div className="shell-wide flex flex-col items-center py-24 text-center sm:py-32">
        <h2 id="final-cta" className="display text-[clamp(52px,10vw,150px)]" style={{ fontStretch: "120%" }}>
          Go on.
          <br />
          {/* The portfolio's "Let's (talk)", with a greeting from each accent rolling through the brackets. */}
          <span className="block pt-2 text-[0.62em] leading-[1.05]">
            Say <RollingWord words={GREETINGS} label="something" />
          </span>
        </h2>
        <div className="mt-10 flex h-24 w-full max-w-[420px] items-center justify-center">
          <AnimatePresence mode="wait">
            {rec.state === "listening" ? (
              <motion.div key="w" className="w-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <LiveWave levels={rec.levels} height={80} color="var(--accent)" />
              </motion.div>
            ) : said ? (
              <motion.div key="m" className="flex items-center gap-4 text-left" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Mascot accent={accent} mood="grin" size={84} />
                <p className="max-w-[26ch] text-lg font-medium">{rec.transcript ? <>“{rec.transcript}”. That&apos;s the spirit. Now let&apos;s make it a habit.</> : "That's the spirit. Now let's make it a habit."}</p>
              </motion.div>
            ) : (
              <motion.button
                key="b"
                type="button"
                onClick={() => rec.start()}
                whileTap={{ scale: 0.9 }}
                whileHover={{ scale: 1.05 }}
                className="relative inline-flex size-24 items-center justify-center rounded-full bg-accent text-on-accent"
                aria-label="Press and say something (nothing is saved)"
              >
                <span className="absolute inset-0 animate-ring rounded-full bg-accent" />
                <Icon name="mic" size={36} className="relative" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
        <p className="mt-6 max-w-[44ch] text-lg text-white/70">Start free with a daily set in the accent you love. Ten minutes, no card, no pressure.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href={`/join?accent=${accent}`} size="xl" variant="accent" iconRight="arrowRight">
            Start learning free
          </ButtonLink>
          <ButtonLink href="/demo" size="xl" variant="ghost" className="text-white ring-2 ring-inset ring-white/25 hover:bg-white/10">
            Try a lesson first
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
