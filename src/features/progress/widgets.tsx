"use client";

import { motion } from "motion/react";
import { ACCENTS } from "@/design/accents";
import { AccentMark } from "@/design/brand";
import { Icon } from "@/design/icons";
import { DemoTag, ProgressRing } from "@/design/ui";
import { LEADERBOARD, LEARNER, type Badge } from "@/mock/learning";

const TONE: Record<Badge["tone"], { bg: string; fg: string; ring: string }> = {
  au: { bg: "#FFBE0B", fg: "#17132B", ring: "#FFE08A" },
  uk: { bg: "#DA3224", fg: "#FFFFFF", ring: "#F7C6BD" },
  us: { bg: "#2D4EF5", fg: "#FFFFFF", ring: "#C2CDFF" },
  aura: { bg: "#7C5CFF", fg: "#FFFFFF", ring: "#D9CFFF" },
  flame: { bg: "#FF6A1A", fg: "#FFFFFF", ring: "#FFD0B0" },
  good: { bg: "#0B8F5C", fg: "#FFFFFF", ring: "#B5E8D1" },
};

/** A rosette medal. Locked badges are drawn in outline with their progress. */
export function Medal({ badge, size = 72, locked }: { badge: Badge; size?: number; locked?: boolean }) {
  const t = TONE[badge.tone];
  const isLocked = locked ?? !badge.got;
  const pts = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 44 : 49;
    const a = (Math.PI * i) / 12 - Math.PI / 2;
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        <polygon points={pts} fill={isLocked ? "#ECEAF4" : t.bg} stroke={isLocked ? "#D7D3E4" : "#17132B"} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="33" fill="none" stroke={isLocked ? "#D7D3E4" : t.ring} strokeWidth="3" strokeDasharray="3 5" />
      </svg>
      <span className="relative" style={{ color: isLocked ? "#A39DBA" : t.fg }}>
        <Icon name={isLocked && !badge.progress ? "lock" : badge.icon} size={Math.round(size * 0.36)} filled={!isLocked && ["star", "flame", "aura"].includes(badge.icon)} />
      </span>
    </span>
  );
}

export function WeekDots({ week = LEARNER.week, today = 3, goal = 10 }: { week?: number[]; today?: number; goal?: number }) {
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  return (
    <ol className="grid grid-cols-7 gap-1.5" aria-label="This week">
      {days.map((d, i) => {
        const mins = week[i];
        const done = mins >= goal;
        const part = !done && mins > 0;
        const future = i > today;
        return (
          <li key={i} className="flex flex-col items-center gap-1.5" aria-label={`${["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][i]}: ${future ? "upcoming" : `${mins} minutes`}`}>
            <span className={`flex size-9 items-center justify-center rounded-full ${done ? "bg-flame text-white" : part ? "bg-flame-tint text-flame ring-2 ring-flame ring-inset" : future ? "bg-night/[0.04]" : "bg-night/[0.07] text-faint"} ${i === today ? "ring-offset-2 outline-2 outline-offset-2 outline-night/30" : ""}`}>
              {done ? <Icon name="flame" size={16} /> : part ? <span className="text-[11px] font-bold">{mins}</span> : null}
            </span>
            <span className={`text-[11px] font-semibold ${i === today ? "text-night" : "text-faint"}`}>{d}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function StreakFlame({ n = LEARNER.streak, size = 96 }: { n?: number; size?: number }) {
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size * 1.12 }} aria-label={`${n}-day streak`} role="img">
      <motion.svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full text-flame" animate={{ scaleY: [1, 1.04, 0.98, 1.03, 1], scaleX: [1, 0.98, 1.02, 0.99, 1] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} style={{ originY: 1 }} aria-hidden="true">
        <path d="M12 23c-4.4 0-8-3.2-8-7.6 0-3.4 1.9-5.4 3.6-7.1.3 2 1.5 3.4 2.9 3.9C10.1 8.5 12 5.3 14.3 2.8c.5 3.6 2.6 5.6 4.1 7.6A8 8 0 0 1 20 15.4c0 4.4-3.6 7.6-8 7.6z" fill="currentColor" stroke="#17132B" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M12 21c-2 0-3.6-1.4-3.6-3.4 0-1.7 1-2.7 1.9-3.5.2 1 .8 1.6 1.5 1.8 0-1.6.9-3.1 2-4.3.3 1.8 1.4 2.8 2 3.8.4.6.6 1.3.6 2.1 0 2-1.6 3.5-4.4 3.5z" fill="#FFD166" />
      </motion.svg>
      <span className="display relative mt-[28%] text-night tabular" style={{ fontSize: size * 0.28 }} aria-hidden="true">
        {n}
      </span>
    </span>
  );
}

export function AuraLevel({ compact = false }: { compact?: boolean }) {
  const L = LEARNER;
  const pct = (L.aura - L.levelFloor) / (L.nextLevelAt - L.levelFloor);
  return (
    <div className="flex items-center gap-4">
      <ProgressRing value={pct} size={compact ? 64 : 84} stroke={compact ? 7 : 9} color="var(--color-aura)" label={`Level ${L.level}, ${Math.round(pct * 100)} percent to the next level`}>
        <span className="text-center leading-none">
          <span className="block text-[10px] font-semibold text-mute">LV</span>
          <span className={`display-tight ${compact ? "text-xl" : "text-2xl"}`}>{L.level}</span>
        </span>
      </ProgressRing>
      <div className="min-w-0">
        <p className="text-[15px] font-semibold">{L.levelName}</p>
        <p className="text-sm text-mute tabular">
          {L.aura.toLocaleString("en-GB")} Aura · {(L.nextLevelAt - L.aura).toLocaleString("en-GB")} to level {L.level + 1}
        </p>
      </div>
    </div>
  );
}

export function LeagueMini({ rows = 5 }: { rows?: number }) {
  const list = LEADERBOARD.slice(0, rows);
  return (
    <ol className="flex flex-col gap-1">
      {list.map((p, i) => (
        <li key={p.name} className={`flex items-center gap-3 rounded-2xl px-2.5 py-2 ${p.you ? "bg-aura-tint" : ""}`}>
          <span className={`w-5 text-center text-sm font-bold tabular ${i < 3 ? "text-night" : "text-faint"}`}>{i + 1}</span>
          <span className="flex size-8 items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: p.color }} aria-hidden="true">
            {p.name[0]}
          </span>
          <span className="flex-1 truncate text-[15px] font-medium">
            {p.name}
            {p.you && <span className="ml-1.5 text-xs font-semibold text-aura-deep">You</span>}
          </span>
          <span className="text-faint" title={ACCENTS[p.accent].long}>
            <AccentMark id={p.accent} size={16} />
          </span>
          <span className="w-14 text-right text-sm font-semibold tabular">{p.aura.toLocaleString("en-GB")}</span>
        </li>
      ))}
    </ol>
  );
}

export function ExampleNote({ className = "" }: { className?: string }) {
  return <DemoTag className={className} />;
}
