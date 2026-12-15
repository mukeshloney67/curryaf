"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { AccentOrAll } from "./accents";
import { Icon, type IconName } from "./icons";

/** Overlays render into #cf-portal, inside .site-root, so they inherit fonts, focus rings and tokens. */
function usePortal() {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => setEl(document.getElementById("cf-portal") ?? document.body), []);
  return el;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

/** Keeps Tab inside the dialog, closes on Escape and gives focus back on close. */
function useDialogFocus(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const root = ref.current;
    const t = setTimeout(() => {
      const first = root?.querySelector<HTMLElement>("[data-autofocus]") ?? root?.querySelector<HTMLElement>(FOCUSABLE);
      first?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      if (e.key !== "Tab" || !root) return;
      const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, [open, onClose]);
  return ref;
}

/**
 * Bottom sheet on phones, centred card on larger screens.
 * Drag the handle down to dismiss on touch.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  accent,
  wide = false,
  hideTitle = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  accent?: AccentOrAll;
  wide?: boolean;
  hideTitle?: boolean;
}) {
  const portal = usePortal();
  const ref = useDialogFocus(open, onClose);
  const id = useId();
  const reduce = useReducedMotion();
  if (!portal) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" data-accent={accent}>
          <motion.div className="absolute inset-0 bg-night/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-t`}
            aria-describedby={description ? `${id}-d` : undefined}
            className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[32px] bg-paper p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-float sm:rounded-[32px] sm:p-7 ${wide ? "sm:max-w-[760px]" : "sm:max-w-[520px]"}`}
            initial={reduce ? { opacity: 0 } : { y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: "100%", opacity: 0.6 }}
            transition={{ type: "spring", stiffness: 420, damping: 40 }}
            drag={reduce ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-night/15 sm:hidden" aria-hidden="true" />
            <div className={`mb-4 flex items-start justify-between gap-4 ${hideTitle ? "sr-only" : ""}`}>
              <div>
                <h2 id={`${id}-t`} className="display-tight text-2xl">
                  {title}
                </h2>
                {description && (
                  <p id={`${id}-d`} className="mt-1 text-[15px] text-mute">
                    {description}
                  </p>
                )}
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-night/10 hover:bg-mist">
                <Icon name="x" size={20} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    portal,
  );
}

/* ── Toasts ────────────────────────────────────────────────────────────── */

type ToastT = { id: number; text: string; icon?: IconName; tone?: "night" | "good" | "bad" | "aura" };
let toasts: ToastT[] = [];
let tid = 0;
const tl = new Set<() => void>();
const emitT = () => tl.forEach((l) => l());

export function toast(text: string, opts: { icon?: IconName; tone?: ToastT["tone"] } = {}) {
  const t = { id: ++tid, text, ...opts };
  toasts = [...toasts.slice(-2), t];
  emitT();
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id);
    emitT();
  }, 3600);
}

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      tl.add(l);
      return () => tl.delete(l);
    },
    () => toasts,
    () => toasts,
  );
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom))] z-[90] flex flex-col items-center gap-2 px-4 lg:bottom-6">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
            className={`flex max-w-[420px] items-center gap-2.5 rounded-full py-3 pr-5 pl-4 text-[15px] font-medium shadow-float ${
              t.tone === "good" ? "bg-good text-white" : t.tone === "bad" ? "bg-bad text-white" : t.tone === "aura" ? "bg-aura text-white" : "bg-night text-white"
            }`}
          >
            {t.icon && <Icon name={t.icon} size={18} />}
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ── Confetti ──────────────────────────────────────────────────────────── */

const CONFETTI = ["#FFBE0B", "#DA3224", "#2D4EF5", "#7C5CFF", "#0B8F5C", "#FF6A1A"];

/** A short burst from the top of the screen. Change `fire` to launch again. Skipped with reduced motion. */
export function Confetti({ fire, count = 70 }: { fire: number; count?: number }) {
  const reduce = useReducedMotion();
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        i,
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        dur: 1.8 + Math.random() * 1.4,
        drift: (Math.random() - 0.5) * 220,
        turn: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540),
        w: 6 + Math.random() * 8,
        h: 8 + Math.random() * 10,
        c: CONFETTI[i % CONFETTI.length],
        round: Math.random() > 0.7,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fire, count],
  );
  if (!fire || reduce) return null;
  return (
    <div key={fire} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[95] overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.i}
          className="absolute top-0 block"
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.round ? p.w : p.h,
              background: p.c,
              borderRadius: p.round ? 999 : 2,
              animation: `cf-fall ${p.dur}s ${p.delay}s cubic-bezier(.2,.6,.35,1) forwards`,
              "--drift": `${p.drift}px`,
              "--turn": `${p.turn}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
