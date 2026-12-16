"use client";

/**
 * Site-wide wiring: motion settings (the device's, or the learner's own "Reduce motion"), the
 * offline banner, toasts, page-view analytics and the portal that sheets render into.
 */
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/design/icons";
import { Toaster } from "@/design/overlay";
import { useMe } from "./session";
import { setSoundEffects } from "./sfx";
import { track } from "./track";

/** Mirrors the learner's Reduce motion setting onto <html> so CSS animations stop too. */
function MotionAttr({ on }: { on: boolean }) {
  useEffect(() => {
    document.documentElement.toggleAttribute("data-reduce-motion", on);
    return () => document.documentElement.removeAttribute("data-reduce-motion");
  }, [on]);
  return null;
}

/** A banner while the browser is offline. Lessons in progress keep working; saving waits. */
export function OfflineBanner() {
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
  return (
    <AnimatePresence>
      {offline && (
        <motion.div
          role="status"
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 34 }}
          className="fixed inset-x-0 top-0 z-[85] flex justify-center p-2 pt-[max(8px,env(safe-area-inset-top))]"
        >
          <div className="flex max-w-[560px] items-center gap-3 rounded-full bg-night py-2.5 pr-4 pl-4 text-sm text-white shadow-float">
            <Icon name="wifiOff" size={18} className="text-au" />
            <span>
              <strong className="font-semibold">You&apos;re offline.</strong> We&apos;ll save your progress when you&apos;re back.
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PageViews() {
  const path = usePathname();
  useEffect(() => {
    track("page_view");
  }, [path]);
  return null;
}

export function SiteProviders({ children }: { children: ReactNode }) {
  const { learner } = useMe();
  const reduce = !!learner?.prefs.reduceMotion;
  const sounds = learner?.prefs.sounds !== false;
  useEffect(() => setSoundEffects(sounds), [sounds]);
  return (
    <MotionConfig reducedMotion={reduce ? "always" : "user"}>
      {children}
      <OfflineBanner />
      <Toaster />
      <MotionAttr on={reduce} />
      <PageViews />
      <div id="cf-portal" />
    </MotionConfig>
  );
}
