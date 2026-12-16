"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Segmented } from "@/design/ui";
import { setProto } from "@/prototype/store";
import { useAppAccent } from "../app/accent";
import { KineticText } from "@/design/kinetic";

/** Accent picker for practice screens. Changing it changes the learner's current accent. */
export function AccentPick({ value, onChange }: { value: AccentId; onChange?: (a: AccentId) => void }) {
  return (
    <Segmented
      label="Accent"
      value={value}
      onChange={(a) => {
        setProto({ accent: a });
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
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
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
