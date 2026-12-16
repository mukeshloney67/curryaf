"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Segmented } from "@/design/ui";
import { toast } from "@/design/overlay";
import { api, errorText } from "@/lib/api";
import { refreshProgress, useSetAccent } from "@/lib/session";
import { track } from "@/lib/track";
import type { PracticeResult } from "@/lib/types";
import { useAppAccent } from "../app/accent";
import { KineticText } from "@/design/kinetic";

/** Accent picker for practice screens. Changing it changes the learner's current accent. */
export function AccentPick({ value, onChange }: { value: AccentId; onChange?: (a: AccentId) => void }) {
  const setAccent = useSetAccent();
  return (
    <Segmented
      label="Accent"
      value={value}
      onChange={(a) => {
        setAccent(a);
        onChange?.(a);
      }}
      indicatorClass="bg-accent"
      activeText="text-on-accent"
      options={ACCENT_ORDER.map((id) => ({ value: id, label: ACCENTS[id].name, ariaLabel: ACCENTS[id].long }))}
      render={(o, on) => (
        <>
          <span className={on ? "" : "grayscale-[0.4]"}>
            <AccentBadge id={o.value as AccentId} size={24} />
          </span>
          <span className="hidden sm:inline">{o.label}</span>
        </>
      )}
    />
  );
}

export function PracticeHeader({ title, sub, icon, children }: { title: string; sub: string; icon: Parameters<typeof Icon>[0]["name"]; children?: ReactNode }) {
  const accent = useAppAccent();
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <Link href="/practice" className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-mute hover:text-night">
          <Icon name="arrowLeft" size={18} /> Practice
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-accent text-on-accent">
            <Icon name={icon} size={24} />
          </span>
          <KineticText as="h1" trigger="mount" pace="title" text={title} className="display-tight text-[clamp(34px,4.4vw,52px)]" />
        </div>
        <p className="mt-2 max-w-[56ch] text-[16px] text-night/75">{sub}</p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {children}
        <AccentPick value={accent} />
      </div>
    </div>
  );
}

/* ── Saving practice ──────────────────────────────────────────────── */

type PracticeBody = {
  skill: "speaking" | "pronunciation" | "listening" | "vocabulary" | "grammar" | "slang";
  accent: AccentId | null;
  seconds: number;
  results: { item?: string; correct: boolean }[];
  known?: string[];
};

/**
 * Saves a finished practice round: minutes and accuracy count towards progress, misses go into
 * revision, and Aura is added (up to a daily cap). Shows what was earned.
 */
export async function savePractice(body: PracticeBody): Promise<PracticeResult | null> {
  try {
    const r = await api<PracticeResult>("/api/practice", { body: { ...body, seconds: Math.min(3600, Math.round(body.seconds)) } });
    if (r.aura) toast(`+${r.aura} Aura`, { icon: "aura", tone: "good" });
    for (const b of r.badges) toast(`Badge unlocked: ${b.name}`, { icon: "star", tone: "good" });
    track("practice_done", { skill: body.skill });
    refreshProgress();
    return r;
  } catch (e) {
    toast(errorText(e));
    return null;
  }
}

/** Seconds since the round started; `restart` begins a new one. */
export function useStopwatch() {
  const at = useRef(0);
  useEffect(() => {
    at.current = Date.now();
  }, []);
  return useMemo(() => ({ seconds: () => (Date.now() - at.current) / 1000, restart: () => (at.current = Date.now()) }), []);
}
