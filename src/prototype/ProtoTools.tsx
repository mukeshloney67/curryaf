"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Icon } from "@/design/icons";
import { Switch } from "@/design/ui";
import { resetProto, setPrefs, setProto, setSim, signInDemo, signOutDemo, useProto } from "./store";

/**
 * Review tools for Phase 1. A small tab on the left edge opens a panel to jump between
 * signed-out / signed-in, first-time / returning, and to preview offline and empty states.
 * Not part of the product design.
 */
export function ProtoTools() {
  const s = useProto();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="proto-panel"
        className="fixed top-[38%] left-0 z-[70] flex items-center rounded-r-lg bg-night/80 py-2.5 pr-1 pl-0.5 text-[10px] font-semibold tracking-wide text-white shadow-float [writing-mode:vertical-rl] hover:bg-night focus-visible:bg-night sm:py-3 sm:pr-1.5 sm:pl-1 sm:text-[11px] print:hidden"
      >
        <span className="rotate-180">Prototype</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.aside
            id="proto-panel"
            aria-label="Prototype review tools"
            initial={{ x: -340, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -340, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
            className="fixed top-1/2 left-2 z-[75] max-h-[86dvh] w-[300px] -translate-y-1/2 overflow-y-auto rounded-[24px] bg-night p-4 text-white shadow-float"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">Prototype review</p>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close review tools" className="inline-flex size-9 items-center justify-center rounded-full hover:bg-white/10">
                <Icon name="x" size={18} />
              </button>
            </div>
            <p className="mb-3 text-[13px] leading-snug text-white/65">Phase 1 design only. Everything here is simulated in your browser. Nothing touches real accounts.</p>
            <Link href="/prototype" className="mb-2 flex min-h-11 items-center justify-between rounded-xl bg-white/10 px-3 text-sm font-semibold hover:bg-white/15">
              Screen map <Icon name="arrowRight" size={16} />
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="min-h-11 rounded-xl bg-white/10 px-2 text-[13px] font-semibold hover:bg-white/15"
                onClick={() => {
                  signOutDemo();
                  router.push("/");
                }}
              >
                Signed out
              </button>
              <button
                type="button"
                className="min-h-11 rounded-xl bg-white/10 px-2 text-[13px] font-semibold hover:bg-white/15"
                onClick={() => {
                  signInDemo();
                  router.push("/home");
                }}
              >
                Returning learner
              </button>
              <button
                type="button"
                className="min-h-11 rounded-xl bg-white/10 px-2 text-[13px] font-semibold hover:bg-white/15"
                onClick={() => {
                  signInDemo({ fresh: true });
                  router.push("/home");
                }}
              >
                First-time learner
              </button>
              <button
                type="button"
                className="min-h-11 rounded-xl bg-white/10 px-2 text-[13px] font-semibold hover:bg-white/15"
                onClick={() => {
                  signInDemo({ fresh: true });
                  router.push("/onboarding");
                }}
              >
                Onboarding
              </button>
            </div>
            <div className="mt-3 divide-y divide-white/10 rounded-xl bg-white/5 px-3 [&_p]:text-white/60">
              <Switch label="Offline" description="Show the connection banner" checked={s.sim.offline} onChange={(v) => setSim({ offline: v })} />
              <Switch label="Empty states" description="Lists with nothing in them" checked={s.sim.empty} onChange={(v) => setSim({ empty: v })} />
              <Switch label="Plus plan" description="Unlocks locked content" checked={s.plan === "plus"} onChange={(v) => setProto({ plan: v ? "plus" : "free" })} />
              <Switch label="Reduce motion" checked={s.prefs.reduceMotion} onChange={(v) => setPrefs({ reduceMotion: v })} />
            </div>
            <button
              type="button"
              onClick={() => {
                resetProto();
                router.push("/");
              }}
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-semibold text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Icon name="refresh" size={16} /> Reset prototype
            </button>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

/** Connection banner: real browser offline events, or the review toggle. */
export function OfflineBanner() {
  const s = useProto();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const up = () => setOffline(!navigator.onLine);
    up();
    window.addEventListener("online", up);
    window.addEventListener("offline", up);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", up);
    };
  }, []);
  const show = offline || s.sim.offline;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role="status"
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 34 }}
          className="fixed inset-x-0 top-0 z-[85] flex justify-center p-2 pt-[max(8px,env(safe-area-inset-top))]"
        >
          <div className="flex max-w-[560px] items-center gap-3 rounded-full bg-night py-2.5 pr-2.5 pl-4 text-sm text-white shadow-float">
            <Icon name="wifiOff" size={18} className="text-au" />
            <span>
              <strong className="font-semibold">You're offline.</strong> Downloaded lessons still work. Progress syncs when you're back.
            </span>
            {s.sim.offline && (
              <button type="button" onClick={() => setSim({ offline: false })} className="min-h-9 shrink-0 rounded-full bg-white/15 px-3 text-[13px] font-semibold hover:bg-white/25">
                Retry
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Mirrors the Reduce motion preference onto <html> so CSS animations stop too. */
export function MotionAttr() {
  const s = useProto();
  useEffect(() => {
    document.documentElement.toggleAttribute("data-reduce-motion", s.prefs.reduceMotion);
    return () => document.documentElement.removeAttribute("data-reduce-motion");
  }, [s.prefs.reduceMotion]);
  return null;
}
