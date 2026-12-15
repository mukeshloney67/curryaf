"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * A small anchored panel (streak, notifications, account menu). Closes on outside click and
 * Escape, and returns focus to its trigger.
 */
export function Popover({
  trigger,
  children,
  label,
  align = "right",
  width = 340,
  menu = false,
}: {
  trigger: (p: { open: boolean; toggle: () => void; props: Record<string, unknown> }) => ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  label: string;
  align?: "left" | "right" | "center";
  width?: number;
  menu?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        (wrap.current?.querySelector("[data-pop-trigger]") as HTMLElement | null)?.focus();
      }
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    // Move focus into menus so arrow-free keyboard use still works.
    if (menu) setTimeout(() => (wrap.current?.querySelector("[role=menuitem]") as HTMLElement | null)?.focus(), 30);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open, menu]);

  const pos = align === "right" ? "right-0" : align === "left" ? "left-0" : "left-1/2 -translate-x-1/2";
  return (
    <div ref={wrap} className="relative">
      {trigger({
        open,
        toggle: () => setOpen((o) => !o),
        props: { "aria-expanded": open, "aria-controls": id, "aria-haspopup": menu ? "menu" : "dialog", "data-pop-trigger": true },
      })}
      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            role={menu ? "menu" : "dialog"}
            aria-label={label}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 520, damping: 34 }}
            style={{ width, transformOrigin: align === "right" ? "top right" : "top left" }}
            className={`absolute top-[calc(100%+10px)] z-[60] max-w-[calc(100vw-24px)] rounded-[24px] bg-white p-2 text-night shadow-float ring-1 ring-night/[0.06] ${pos}`}
          >
            {typeof children === "function" ? children(close) : children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
