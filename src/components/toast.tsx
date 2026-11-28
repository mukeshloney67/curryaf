"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";

type Action = { label: string; href: string };
type Toast = { id: number; text: string; action?: Action };

let current: Toast | null = null;
let nextId = 0;
const listeners = new Set<() => void>();

function show(t: Toast | null) {
  current = t;
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Short message at the bottom of the screen, optionally with somewhere useful to go. */
export function toast(text: string, action?: Action) {
  show({ id: ++nextId, text, action });
}

export function Toaster() {
  const t = useSyncExternalStore(subscribe, () => current, () => null);

  useEffect(() => {
    if (!t) return;
    const timer = setTimeout(() => show(null), t.action ? 7000 : 4500);
    return () => clearTimeout(timer);
  }, [t]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {t && (
        <div key={t.id} className="anim-in pointer-events-auto flex max-w-[560px] flex-wrap items-center gap-3 rounded-[22px] border-[3px] border-ink bg-lime py-2.5 pr-2.5 pl-5 text-ink shadow-[5px_5px_0_#FF8AD1]">
          <span className="min-w-0 flex-1 basis-[220px] text-[15px] leading-snug font-extrabold">{t.text}</span>
          {t.action && (
            <Link href={t.action.href} onClick={() => show(null)} className="flex min-h-11 items-center rounded-full bg-ink px-4 text-sm font-extrabold text-white">
              {t.action.label}
            </Link>
          )}
          <button type="button" aria-label="Dismiss message" onClick={() => show(null)} className="flex size-11 cursor-pointer items-center justify-center rounded-full text-2xl font-extrabold">
            ×
          </button>
        </div>
      )}
    </div>
  );
}

/** A button for things that aren't built yet: it says so instead of doing nothing. */
export function ToastButton({ message, action, className, children }: { message: string; action?: Action; className?: string; children: ReactNode }) {
  return (
    <button type="button" onClick={() => toast(message, action)} className={`cursor-pointer text-left ${className ?? ""}`}>
      {children}
    </button>
  );
}
