"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import type { AccentId } from "@/design/accents";
import { Icon } from "@/design/icons";
import { toast } from "@/design/overlay";
import { ProgressBar, Tag } from "@/design/ui";
import { KIND, type Lesson, type Unit } from "@/content/curriculum";
import { useLearner } from "@/lib/session";

/*
 * Each accent draws its path differently:
 *   British  — an underground line: stations on a red rail.
 *   American — a highway: exit signs along the road.
 *   Australian — a coastal walk: buoys along a sandy track.
 */

function Pulse({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return <motion.span aria-hidden="true" className={`absolute inset-0 rounded-full ${className}`} initial={{ scale: 1, opacity: 0.55 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }} />;
}

function Marker({ accent, l }: { accent: AccentId; l: Lesson }) {
  const st = l.status;
  if (accent === "us") {
    const tone = st === "locked" ? "bg-[#C9C6D6] text-white" : st === "current" ? "bg-[#0E7A4E] text-white ring-4 ring-au" : "bg-[#0E7A4E] text-white";
    return (
      <span className={`relative inline-flex h-[42px] w-[58px] flex-col items-center justify-center rounded-[8px] p-[3px] ${tone}`}>
        {st === "current" && <Pulse className="rounded-[10px] bg-au" />}
        <span className="relative flex h-full w-full flex-col items-center justify-center rounded-[5px] border-2 border-white/90 leading-none">
          {st === "done" ? (
            <Icon name="check" size={18} stroke={3} />
          ) : st === "locked" ? (
            <Icon name="lock" size={15} />
          ) : (
            <>
              <span className="text-[8px] font-bold tracking-wider">EXIT</span>
              <span className="voice-us text-[17px] leading-none">{l.index}</span>
            </>
          )}
        </span>
      </span>
    );
  }
  if (accent === "au") {
    if (st === "current")
      return (
        <span className="relative inline-flex size-[42px] items-center justify-center rounded-full ring-[3px] ring-night">
          <Pulse className="bg-au" />
          <span className="relative block size-full overflow-hidden rounded-full" style={{ background: "linear-gradient(135deg, #DA3224 0 50%, #FFBE0B 50% 100%)" }} />
        </span>
      );
    return (
      <span className={`relative inline-flex size-[38px] items-center justify-center rounded-full ring-[3px] ${st === "done" ? "bg-au text-night ring-night" : st === "next" ? "bg-white text-au-deep ring-night/70" : "bg-[#F3E6C4] text-[#B9A57A] ring-[#E3D2A6]"}`}>
        {st === "done" ? <Icon name="check" size={18} stroke={3} /> : st === "locked" ? <Icon name="lock" size={15} /> : <span className="text-sm font-bold">{l.index}</span>}
      </span>
    );
  }
  // uk
  return (
    <span className={`relative inline-flex items-center justify-center rounded-full ${st === "current" ? "size-[40px] bg-white ring-[6px] ring-night" : "size-[30px] ring-[5px]"} ${st === "done" ? "bg-uk text-white ring-night" : st === "next" ? "bg-white ring-night" : st === "locked" ? "bg-white ring-[#D3CFDF]" : ""}`}>
      {st === "current" && <Pulse className="bg-uk" />}
      {st === "done" && <Icon name="check" size={14} stroke={3.2} className="relative" />}
      {st === "locked" && <Icon name="lock" size={12} className="relative text-faint" />}
      {st === "current" && <span className="relative size-3 rounded-full bg-uk" />}
    </span>
  );
}

function Rail({ accent }: { accent: AccentId }) {
  if (accent === "us")
    return (
      <span aria-hidden="true" className="absolute top-0 bottom-0 left-[29px] w-[30px] -translate-x-1/2 bg-[#3A3650]">
        <span className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-[repeating-linear-gradient(to_bottom,#FFBE0B_0_14px,transparent_14px_26px)]" />
      </span>
    );
  if (accent === "au") return <span aria-hidden="true" className="absolute top-0 bottom-0 left-[29px] w-0 -translate-x-1/2 border-l-[7px] border-dotted border-[#E7CB8C]" />;
  return <span aria-hidden="true" className="absolute top-0 bottom-0 left-[29px] w-[10px] -translate-x-1/2 bg-uk" />;
}

function UnitHead({ u, accent }: { u: Unit; accent: AccentId }) {
  const label = `Unit ${u.n}`;
  const meta = (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Tag tone="white">
        {u.stage.cefr} · {u.stage.name}
      </Tag>
      <span className="flex min-w-[140px] flex-1 items-center gap-2 text-sm font-semibold text-mute">
        <ProgressBar value={u.done / u.lessons.length} height={6} className="max-w-[160px]" label={`${label} progress`} />
        {u.done}/{u.lessons.length}
      </span>
    </div>
  );
  if (accent === "us")
    return (
      <div className="flex items-start gap-4">
        <svg viewBox="0 0 60 64" className="h-[64px] w-[60px] shrink-0" aria-hidden="true">
          <path d="M30 3c8 5 17 6 26 4 2 22-4 42-26 54C8 49 2 29 4 7c9 2 18 1 26-4z" fill="#14238F" stroke="#fff" strokeWidth="3" />
          <path d="M6 18h48" stroke="#DA3224" strokeWidth="7" />
          <text x="30" y="47" textAnchor="middle" fill="#fff" fontSize="24" fontFamily="var(--font-shoulders)" fontWeight="800">
            {u.n}
          </text>
        </svg>
        <div className="min-w-0 flex-1">
          <h3 className="voice-us text-[32px] leading-none uppercase">{u.title}</h3>
          <p className="mt-1 text-[15px] text-mute">{u.blurb}</p>
          {meta}
        </div>
      </div>
    );
  if (accent === "au")
    return (
      <div className="rounded-[22px] bg-au px-5 py-4 text-night shadow-[0_4px_0_0_#6B4800]">
        <p className="text-sm font-semibold opacity-70">{label}</p>
        <h3 className="voice-au text-[26px] leading-tight">{u.title}</h3>
        <p className="mt-1 text-[15px] opacity-80">{u.blurb}</p>
        {meta}
      </div>
    );
  return (
    <div className="flex items-start gap-4">
      <span className="relative mt-1 inline-flex h-[44px] w-[58px] shrink-0 items-center justify-center" aria-hidden="true">
        <span className="absolute size-[44px] rounded-full border-[7px] border-uk bg-white" />
        <span className="relative rounded-[3px] bg-night px-1.5 py-0.5 text-[11px] font-bold text-white">U{u.n}</span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-mute">{label}</p>
        <h3 className="voice-uk text-[32px] leading-tight">{u.title}</h3>
        <p className="mt-0.5 text-[15px] text-mute">{u.blurb}</p>
        {meta}
      </div>
    </div>
  );
}

function Row({ l, accent, plan }: { l: Lesson; accent: AccentId; plan: "free" | "plus" }) {
  const K = KIND[l.kind];
  const locked = l.status === "locked" || (l.plus && plan !== "plus");
  const body: ReactNode = (
    <>
      <span className="relative z-[1] flex w-[58px] shrink-0 justify-center">
        <Marker accent={accent} l={l} />
      </span>
      <span className={`flex min-w-0 flex-1 items-center gap-3 rounded-[20px] px-4 py-3 transition ${l.status === "current" ? "bg-white shadow-lift ring-2 ring-accent" : locked ? "" : "group-hover:bg-white"}`}>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-[16px] font-semibold ${locked ? "text-faint" : ""}`}>{l.title}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-mute">
            <Icon name={K.icon} size={14} /> {K.label} · {l.minutes} min
            {l.status === "done" && l.stars ? (
              <span className="ml-1 inline-flex text-au" aria-label={`${l.stars} of 3 stars`}>
                {[1, 2, 3].map((n) => (
                  <Icon key={n} name="star" size={13} className={n <= l.stars! ? "text-au" : "text-night/15"} />
                ))}
              </span>
            ) : null}
          </span>
        </span>
        {l.plus && <Tag tone="aura" icon="crown">Plus</Tag>}
        {l.status === "current" && <Tag tone="accent">You are here</Tag>}
        {!locked && l.status !== "current" && <Icon name="chevronRight" size={18} className="shrink-0 text-faint" />}
      </span>
    </>
  );
  if (locked)
    return (
      <li>
        <button
          type="button"
          className="group flex w-full items-center gap-3 py-1.5 text-left"
          onClick={() => toast(l.plus && plan !== "plus" ? "Bonus lessons are part of Plus." : "Finish the lessons before this one to unlock it.", { icon: l.plus ? "crown" : "lock" })}
          aria-label={`${l.title}, locked`}
        >
          {body}
        </button>
      </li>
    );
  return (
    <li>
      <Link href={`/lesson/${l.id}`} className="group flex items-center gap-3 py-1.5" aria-current={l.status === "current" ? "step" : undefined}>
        {body}
      </Link>
    </li>
  );
}

export function Roadmap({ units, accent }: { units: Unit[]; accent: AccentId }) {
  const { plan } = useLearner();
  return (
    <div className="flex flex-col gap-10">
      {units.map((u) => (
        <section key={u.n} aria-label={`Unit ${u.n}: ${u.title}`} className="flex flex-col gap-4">
          <UnitHead u={u} accent={accent} />
          <ol className="relative">
            <Rail accent={accent} />
            {u.lessons.map((l) => (
              <Row key={l.id} l={l} accent={accent} plan={plan.tier} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
