"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import { EASE } from "@/design/kinetic";

const WORD = "curryaf";
const LAYERS = [
  { color: "text-au", rest: "translate-x-[0.035em] translate-y-[0.02em]", hover: "group-hover:translate-x-0 group-hover:translate-y-0", delay: 0 },
  { color: "text-[#ff6b5e]", rest: "-translate-x-[0.03em]", hover: "group-hover:translate-x-0", delay: 0.09 },
  { color: "text-[#6f86ff]", rest: "-translate-y-[0.025em]", hover: "group-hover:translate-y-0", delay: 0.18 },
];

/**
 * The wordmark printed three times, once per ink, slightly off register. Like the giant name at the
 * foot of the portfolio, its letters rise into view one by one, one ink after another, like three
 * passes through a press. Lines up on hover.
 */
export function RisoWordmark() {
  const reduce = useReducedMotionConfig();
  const layer = "display absolute inset-0 select-none whitespace-nowrap leading-[0.8] transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] mix-blend-multiply";
  return (
    <div aria-hidden="true" className="group relative mx-auto h-[0.8em] w-full max-w-[1440px] overflow-hidden px-[clamp(16px,4vw,48px)] text-[clamp(52px,16.5vw,250px)]" style={{ fontStretch: "130%" }}>
      <motion.div className="relative h-full" initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.5 }}>
        {LAYERS.map((l) => (
          <span key={l.color} className={`${layer} ${l.color} ${l.rest} ${l.hover}`}>
            {[...WORD].map((c, i) => (
              <motion.span
                key={i}
                className="inline-block origin-bottom"
                variants={
                  reduce
                    ? undefined
                    : {
                        hidden: { y: "105%", scaleY: 1.35 },
                        show: { y: "0%", scaleY: 1, transition: { delay: l.delay + i * 0.045, duration: 1.1, ease: EASE.settle } },
                      }
                }
              >
                {c}
              </motion.span>
            ))}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
