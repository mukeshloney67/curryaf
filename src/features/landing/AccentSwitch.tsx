"use client";

import { motion } from "motion/react";
import { useRef, type KeyboardEvent } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentMark } from "@/design/brand";

/**
 * The signature control: three accents, one sliding ink. Arrow keys move between them.
 * Big enough to be the hero's main interaction; also used on the demo and comparison pages.
 */
export function AccentSwitch({ value, onChange, label = "Choose an accent", id = "accent-switch", size = "lg" }: { value: AccentId; onChange: (a: AccentId) => void; label?: string; id?: string; size?: "md" | "lg" }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = ACCENT_ORDER.indexOf(value);
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (idx + d + 3) % 3;
    onChange(ACCENT_ORDER[n]);
    refs.current[n]?.focus();
  };
  const lg = size === "lg";
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKey} className={`grid w-full grid-cols-3 gap-1 rounded-[28px] bg-white p-1.5 shadow-lift ring-1 ring-night/[0.06] sm:inline-grid sm:w-auto sm:rounded-full`}>
      {ACCENT_ORDER.map((a, i) => {
        const on = a === value;
        const A = ACCENTS[a];
        return (
          <button
            key={a}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(a)}
            data-accent={a}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-[22px] px-2 py-2.5 transition-colors duration-300 sm:flex-row sm:gap-2.5 sm:rounded-full ${lg ? "sm:min-h-14 sm:px-5" : "sm:min-h-12 sm:px-4"} ${on ? "text-on-accent" : "text-night hover:bg-accent-tint"}`}
          >
            {on && <motion.span layoutId={`${id}-ink`} className="absolute inset-0 rounded-[22px] bg-accent sm:rounded-full" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative">
              <AccentMark id={a} size={lg ? 24 : 20} />
            </span>
            <span className={`voice relative leading-none ${lg ? "text-[17px] sm:text-[19px]" : "text-[15px] sm:text-base"}`} style={a === "us" ? { fontSize: lg ? "1.3em" : "1.2em" } : undefined}>
              {A.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
