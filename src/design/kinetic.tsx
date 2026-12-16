"use client";

/**
 * Kinetic type and scroll motion, modelled on Mukesh's portfolio
 * (mukeshloney67.github.io/portfolio-site). That site uses GSAP + ScrollTrigger + Lenis;
 * here the same timings and curves are rebuilt on `motion` so the app keeps one animation
 * library. See docs/motion.md for the full reference.
 *
 * Every component here renders plain, still text when reduced motion is on.
 */

import Lenis from "lenis";
import { AnimatePresence, motion, useReducedMotionConfig, useScroll, useSpring, useTransform, type Variants } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useHydrated } from "@/prototype/store";
import type { AccentId } from "./accents";

/**
 * Reduced motion from the device or the in-app setting, decided only after hydration, so the
 * server-rendered markup always matches the first client render.
 */
function useStill() {
  const reduce = useReducedMotionConfig();
  const hydrated = useHydrated();
  return hydrated && !!reduce;
}

/* ── Tokens ───────────────────────────────────────────────────────────────── */

/** The portfolio's GSAP eases as cubic-bezier curves. */
export const EASE = {
  /** power3.out: most entrances and hovers. */
  out: [0.215, 0.61, 0.355, 1] as [number, number, number, number],
  /** power2.in: things leaving. */
  in: [0.55, 0.085, 0.68, 0.53] as [number, number, number, number],
  /** power3.inOut: moves between two resting places. */
  inOut: [0.645, 0.045, 0.355, 1] as [number, number, number, number],
  /** back.out(1.7): letters landing with a small overshoot. */
  back: [0.175, 0.885, 0.32, 1.275] as [number, number, number, number],
  /** The long settle used for big headline letters. */
  settle: [0.16, 1, 0.3, 1] as [number, number, number, number],
};

/** Timings lifted from the portfolio, shortened slightly where an app screen needs to feel quick. */
export const KINETIC = {
  /** Headline letters rise from half a line down, stretched tall, then settle. Portfolio: 1.4s, 0.025 stagger. */
  letters: { duration: 1.1, stagger: 0.025, y: "50%", scaleY: 1.4 },
  /** Page titles in the signed-in app: same move, quicker. */
  title: { duration: 0.8, stagger: 0.02, y: "50%", scaleY: 1.4 },
  /** Blocks slide up from behind a mask. Portfolio: yPercent 110–120, 0.8s, power3.out. */
  block: { duration: 0.8, y: "110%" },
  /** Rolling word in brackets: out 0.35s power2.in, in 0.7s back.out, 0.025 stagger. */
  word: { out: 0.35, in: 0.7, stagger: 0.025, hold: 2200 },
  /** Elastic "give" when pressed. Portfolio: scale by 0.06, back with elastic.out(1, 0.4). */
  give: { scale: 0.94, stiffness: 520, damping: 14 },
};

/** Spread on any motion button for the portfolio's elastic press. */
export const give = {
  whileTap: { scale: KINETIC.give.scale },
  transition: { type: "spring" as const, stiffness: KINETIC.give.stiffness, damping: KINETIC.give.damping },
};

/* ── Letter reveal ────────────────────────────────────────────────────────── */

type Tag = "h1" | "h2" | "h3" | "p" | "span" | "div";

const letter: Variants = {
  hidden: (c: { y: string; scaleY: number }) => ({ y: c.y, scaleY: c.scaleY, opacity: 0 }),
  show: (c: { i: number; delay: number; stagger: number; duration: number }) => ({
    y: "0%",
    scaleY: 1,
    opacity: 1,
    transition: {
      default: { delay: c.delay + c.i * c.stagger, duration: c.duration, ease: EASE.settle },
      opacity: { delay: c.delay + c.i * c.stagger, duration: c.duration * 0.3, ease: "linear" },
    },
  }),
};

/**
 * Splits text into letters that rise into place, one after another.
 * `trigger="view"` waits until the text scrolls into view (once); `"mount"` plays straight away.
 * Screen readers get the plain sentence; the split letters are hidden from them.
 */
export function KineticText({
  text,
  as = "span",
  className = "",
  style,
  id,
  trigger = "view",
  delay = 0,
  pace = "letters",
}: {
  text: string;
  as?: Tag;
  className?: string;
  style?: CSSProperties;
  id?: string;
  trigger?: "view" | "mount";
  delay?: number;
  pace?: "letters" | "title";
}) {
  const reduce = useStill();
  const T = KINETIC[pace];
  if (reduce) {
    const Plain = as;
    return (
      <Plain id={id} className={className} style={style}>
        {text}
      </Plain>
    );
  }
  const M = motion[as];
  const play = trigger === "view" ? { whileInView: "show", viewport: { once: true, amount: 0.4 } } : { animate: "show" };
  let n = 0;
  const words = text.split(" ");
  return (
    <M id={id} className={className} style={style} initial="hidden" {...play}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, wi) => (
          <span key={wi}>
            <span className="inline-block whitespace-nowrap">
              {[...w].map((ch, ci) => {
                const i = n++;
                return (
                  <motion.span key={ci} className="inline-block origin-bottom will-change-transform" variants={letter} custom={{ i, delay, stagger: T.stagger, duration: T.duration, y: T.y, scaleY: T.scaleY }}>
                    {ch}
                  </motion.span>
                );
              })}
            </span>
            {wi < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </M>
  );
}

/* ── Block reveal ─────────────────────────────────────────────────────────── */

/** A block that slides up from behind its own edge as it scrolls into view. */
export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useStill();
  if (reduce) return <div className={className}>{children}</div>;
  // The wrapper is what gets watched: the hidden child sits outside its own mask until it plays.
  return (
    <motion.div className={`overflow-hidden pb-[0.1em] ${className}`} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}>
      <motion.div variants={{ hidden: { y: KINETIC.block.y }, show: { y: "0%", transition: { duration: KINETIC.block.duration, ease: EASE.out, delay } } }}>{children}</motion.div>
    </motion.div>
  );
}

/* ── Hover roll ───────────────────────────────────────────────────────────── */

/**
 * Text whose letters roll up and are replaced from below on hover or keyboard focus of the
 * surrounding link or button (the portfolio's `AppLink` "roll" motion). Pure CSS: see `.roll` in curry.css.
 */
export function RollText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`roll ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="roll-line">
        {[...text].map((c, i) => (
          <span key={i} className="roll-c" style={{ "--i": i } as CSSProperties}>
            {c === " " ? " " : c}
          </span>
        ))}
      </span>
    </span>
  );
}

/* ── Rolling word in brackets ─────────────────────────────────────────────── */

export type RollWord = { text: string; accent?: AccentId; className?: string; style?: CSSProperties };

const rollChar: Variants = {
  hidden: { y: "115%", scaleY: 1.3 },
  show: (i: number) => ({ y: "0%", scaleY: 1, transition: { delay: i * KINETIC.word.stagger, duration: KINETIC.word.in, ease: EASE.back } }),
  gone: (i: number) => ({ y: "-115%", scaleY: 1.3, transition: { delay: i * 0.012, duration: KINETIC.word.out, ease: EASE.in } }),
};

/**
 * "Let's (talk)": a word inside brackets that keeps changing, letters rolling out the top and the
 * next word rolling in from below. The brackets stretch to fit each word.
 * Pauses when off screen or when reduced motion is on (then it shows the first word only).
 */
export function RollingWord({ words, brackets = true, hold = KINETIC.word.hold, className = "", label }: { words: RollWord[]; brackets?: boolean; hold?: number; className?: string; label?: string }) {
  const reduce = useReducedMotionConfig();
  const [i, setI] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (reduce || !visible || words.length < 2) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % words.length), hold);
    return () => window.clearInterval(t);
  }, [reduce, visible, words.length, hold]);
  const w = words[reduce ? 0 : i];
  return (
    <span ref={ref} className={`inline-flex items-baseline ${className}`}>
      <span className="sr-only">{label ?? words.map((x) => x.text).join(", ")}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {brackets && <span className="font-light">(</span>}
        <motion.span layout="size" className="relative inline-flex overflow-hidden px-[0.04em] py-[0.12em] -my-[0.12em]" transition={{ layout: { duration: 0.5, ease: EASE.inOut } }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={w.text} data-accent={w.accent} className={`inline-flex whitespace-pre ${w.className ?? ""}`} style={w.style} initial="hidden" animate="show" exit="gone">
              {[...w.text].map((c, ci) => (
                <motion.span key={ci} className="inline-block origin-bottom" variants={rollChar} custom={ci}>
                  {c === " " ? " " : c}
                </motion.span>
              ))}
            </motion.span>
          </AnimatePresence>
        </motion.span>
        {brackets && <span className="font-light">)</span>}
      </span>
    </span>
  );
}

/* ── Sideways headline ────────────────────────────────────────────────────── */

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * A headline wider than the screen that slides sideways as you scroll down, while the section
 * stays pinned (the portfolio's "From the interface to the (implementation)").
 * With reduced motion it is an ordinary wrapped heading.
 */
export function SidewaysHeadline({ id, children, label, className = "", tone = "paper" }: { id: string; children: ReactNode; label: string; className?: string; tone?: "paper" | "night" }) {
  const reduce = useStill();
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLHeadingElement>(null);
  const [dist, setDist] = useState(0);
  useIsoLayout(() => {
    const el = track.current;
    if (!el) return;
    // Measured on load, once fonts are in, and on resize, but not while a rolling word inside
    // changes width, so the pinned section never changes height under the reader.
    const measure = () => setDist(Math.max(0, el.scrollWidth - window.innerWidth));
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [reduce]);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -dist]);
  const bg = tone === "night" ? "bg-night text-white" : "";
  if (reduce)
    return (
      <section ref={section} aria-labelledby={id} className={`${bg} shell-wide py-20 sm:py-28`}>
        <h2 id={id} className={`display text-[clamp(44px,8vw,120px)] ${className}`}>
          {children}
        </h2>
      </section>
    );
  return (
    <section ref={section} aria-labelledby={id} className={`relative ${bg}`} style={{ height: `calc(100svh + ${dist}px)` }}>
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <motion.h2 ref={track} id={id} aria-label={label} style={{ x }} className={`display w-max px-[6vw] text-[clamp(64px,12vw,200px)] whitespace-nowrap ${className}`}>
          {children}
        </motion.h2>
      </div>
    </section>
  );
}

/* ── Scroll ruler ─────────────────────────────────────────────────────────── */

const TICKS = "repeating-linear-gradient(to bottom, #000 0 1.5px, transparent 1.5px 9px)";

/** Tick marks down the right edge that fill as you scroll (the portfolio's progress ruler). Large screens only. */
export function ScrollRuler() {
  const { scrollYProgress } = useScroll();
  const fill = useSpring(scrollYProgress, { stiffness: 220, damping: 40, restDelta: 0.001 });
  return (
    <div aria-hidden="true" className="pointer-events-none fixed top-1/2 right-3 z-40 hidden h-[42vh] w-2.5 -translate-y-1/2 lg:block" style={{ maskImage: TICKS, WebkitMaskImage: TICKS }}>
      <div className="absolute inset-0 bg-night/15" />
      <motion.div className="absolute inset-0 origin-top bg-night" style={{ scaleY: fill }} />
    </div>
  );
}

/* ── Smooth scroll ────────────────────────────────────────────────────────── */

/**
 * Lenis smooth scrolling for the public pages, as on the portfolio. Off with reduced motion and on
 * touch screens (native scrolling there). Scrolling inside dialogs, menus and anything marked
 * `data-lenis-prevent` stays native.
 */
export function SmoothScroll() {
  const reduce = useReducedMotionConfig();
  useEffect(() => {
    if (reduce || window.matchMedia("(pointer: coarse)").matches) return;
    const lenis = new Lenis({
      lerp: 0.1,
      autoRaf: true,
      anchors: true,
      prevent: (node: HTMLElement) => !!node.closest?.('[role="dialog"],[role="menu"],[data-lenis-prevent]'),
    });
    return () => lenis.destroy();
  }, [reduce]);
  return null;
}
