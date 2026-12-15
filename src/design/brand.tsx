"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import type { AccentId, AccentOrAll } from "./accents";

const NIGHT = "#17132B";
const INK: Record<AccentOrAll, string> = { au: "#FFBE0B", uk: "#DA3224", us: "#2D4EF5", all: "#7C5CFF" };

/* ── Logo ──────────────────────────────────────────────────────────────────── */

/** A speech bubble mid-reply: three typing dots, one per accent. `typing` makes them bounce. */
export function LogoMark({ size = 32, typing = false, light = false }: { size?: number; typing?: boolean; light?: boolean }) {
  const dot = (cx: number, fill: string, i: number) => (
    <circle
      cx={cx}
      cy={15.5}
      r={3.3}
      fill={fill}
      style={typing ? { animation: `cf-typing 1.1s ${i * 0.14}s ease-in-out infinite`, transformBox: "fill-box", transformOrigin: "center" } : undefined}
    />
  );
  return (
    <svg width={size} height={size * 0.9} viewBox="0 0 40 36" aria-hidden="true" className="shrink-0 overflow-visible">
      <path d="M9 2h22a7 7 0 0 1 7 7v13a7 7 0 0 1-7 7H16.5L9 34.5V29a7 7 0 0 1-7-7V9a7 7 0 0 1 7-7z" fill={light ? "#FFFFFF" : NIGHT} />
      {dot(12.2, INK.au, 0)}
      {dot(20, INK.uk, 1)}
      {dot(27.8, light ? INK.us : "#5B78FF", 2)}
    </svg>
  );
}

export function Wordmark({ size = 24, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className="display leading-none" style={{ fontSize: size, color: light ? "#fff" : NIGHT, fontStretch: "118%", letterSpacing: "-0.045em" }}>
      curryaf
    </span>
  );
}

export function Logo({ href = "/", size = 24, light = false, label = "CurryAF home" }: { href?: string; size?: number; light?: boolean; label?: string }) {
  const [hover, setHover] = useState(false);
  return (
    <Link
      href={href}
      aria-label={label}
      className="inline-flex min-h-11 items-center gap-2 rounded-full"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <LogoMark size={size * 1.25} typing={hover} light={light} />
      <Wordmark size={size} light={light} />
    </Link>
  );
}

/* ── Chatni, the mascot ─────────────────────────────────────────────────────
   A speech bubble with a face. Dressed for each accent:
   British: round specs and a flat cap. American: backwards cap. Australian: sunnies and zinc. */

export type Mood = "smile" | "grin" | "wow" | "sad" | "calm" | "wink" | "talk";

const MOUTH: Record<Exclude<Mood, "talk">, { d: string; fill?: boolean }> = {
  smile: { d: "M67 86 Q80 99 93 86" },
  grin: { d: "M64 83 Q80 106 96 83 Z", fill: true },
  wow: { d: "M80 82 a7 8.5 0 1 0 0.01 0 Z", fill: true },
  sad: { d: "M68 95 Q80 85 92 95" },
  calm: { d: "M70 90 Q80 93 90 90" },
  wink: { d: "M67 86 Q80 99 93 86" },
};
const TALK = ["M71 86 Q80 97 89 86 Z", "M72 85 Q80 103 88 85 Z", "M70 87 Q80 92 90 87 Z", "M73 84 Q80 100 87 84 Z"];

export function Mascot({
  accent = "all",
  mood = "smile",
  size = 160,
  talking = false,
  bob = false,
  label,
  className = "",
  style,
}: {
  accent?: AccentOrAll;
  mood?: Mood;
  size?: number;
  talking?: boolean;
  bob?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const [frame, setFrame] = useState(0);
  const speaking = talking || mood === "talk";
  useEffect(() => {
    if (!speaking) return;
    const t = setInterval(() => setFrame((f) => (f + 1 + Math.floor(Math.random() * 2)) % TALK.length), 130);
    return () => clearInterval(t);
  }, [speaking]);

  const fill = INK[accent];
  const cheek = accent === "au" ? "#FF9F43" : accent === "uk" ? "#FF8B7B" : accent === "us" ? "#8FA3FF" : "#B7A6FF";
  const m = speaking ? { d: TALK[frame], fill: true } : MOUTH[mood as Exclude<Mood, "talk">];
  const winking = mood === "wink";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`overflow-visible ${bob ? "animate-bob" : ""} ${className}`}
      style={style}
    >
      {/* soft floor shadow */}
      <ellipse cx="86" cy="152" rx="44" ry="5" fill={NIGHT} opacity="0.12" />
      {/* body */}
      <path
        d="M56 22H104A42 42 0 0 1 146 64V80A42 42 0 0 1 104 122H74L40 146L48 122H56A42 42 0 0 1 14 80V64A42 42 0 0 1 56 22Z"
        fill={fill}
        stroke={NIGHT}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* shine */}
      <path d="M34 58 Q36 40 54 34" stroke="#fff" strokeOpacity="0.55" strokeWidth="5" fill="none" strokeLinecap="round" />
      {/* cheeks */}
      <circle cx="46" cy="86" r="7" fill={cheek} opacity="0.55" />
      <circle cx="114" cy="86" r="7" fill={cheek} opacity="0.55" />

      {/* eyes */}
      <g className={winking ? undefined : "cf-blink"}>
        <ellipse cx="62" cy="66" rx="7" ry="9" fill={NIGHT} />
        <circle cx="64.6" cy="62.4" r="2.3" fill="#fff" />
      </g>
      {winking ? (
        <path d="M91 67 Q98 60 105 67" stroke={NIGHT} strokeWidth="5" fill="none" strokeLinecap="round" />
      ) : (
        <g className="cf-blink">
          <ellipse cx="98" cy="66" rx="7" ry="9" fill={NIGHT} />
          <circle cx="100.6" cy="62.4" r="2.3" fill="#fff" />
        </g>
      )}

      {/* mouth */}
      <path d={m.d} fill={m.fill ? NIGHT : "none"} stroke={NIGHT} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {m.fill && !speaking && mood === "grin" && <path d="M73 95 Q80 101 87 95 Q80 92 73 95Z" fill="#FF7A8A" />}

      {/* accessories */}
      {accent === "uk" && (
        <g>
          {/* flat cap */}
          <path d="M30 42 Q44 8 92 10 Q128 12 134 38 Q120 30 80 30 Q46 30 30 42Z" fill="#3A3358" stroke={NIGHT} strokeWidth="4" strokeLinejoin="round" />
          <path d="M98 31 Q130 26 148 40 Q134 44 112 40" fill="#3A3358" stroke={NIGHT} strokeWidth="4" strokeLinejoin="round" />
          <path d="M50 24 Q80 16 112 22" stroke="#fff" strokeOpacity="0.25" strokeWidth="3" fill="none" strokeDasharray="2 5" />
          {/* round specs */}
          <circle cx="62" cy="66" r="14" fill="#fff" fillOpacity="0.18" stroke={NIGHT} strokeWidth="3.5" />
          <circle cx="98" cy="66" r="14" fill="#fff" fillOpacity="0.18" stroke={NIGHT} strokeWidth="3.5" />
          <path d="M76 64 Q80 60 84 64M48 63 L30 58M112 63 L130 58" stroke={NIGHT} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {accent === "us" && (
        <g>
          {/* backwards cap: dome, strap gap at the front, brim out the back */}
          <path d="M40 36 Q22 30 8 38 Q18 48 42 46" fill="#fff" stroke={NIGHT} strokeWidth="4" strokeLinejoin="round" />
          <path d="M36 42 Q38 8 82 8 Q124 8 128 42 Q82 32 36 42Z" fill="#fff" stroke={NIGHT} strokeWidth="4" strokeLinejoin="round" />
          <path d="M82 9 V36" stroke={NIGHT} strokeWidth="3" />
          <path d="M70 38 Q82 28 94 38" fill={fill} stroke={NIGHT} strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="82" cy="8" r="4" fill={fill} stroke={NIGHT} strokeWidth="3" />
        </g>
      )}
      {accent === "au" && (
        <g>
          {/* sunnies pushed up */}
          <path d="M44 38 Q62 30 80 36 Q98 30 116 38" stroke={NIGHT} strokeWidth="4" fill="none" strokeLinecap="round" />
          <rect x="46" y="28" width="30" height="20" rx="10" fill={NIGHT} />
          <rect x="84" y="28" width="30" height="20" rx="10" fill={NIGHT} />
          <path d="M52 34 L60 34M90 34 L98 34" stroke="#7FE3FF" strokeWidth="3" strokeLinecap="round" />
          {/* zinc */}
          <path d="M40 92 L52 90M108 90 L120 92" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/* ── Accent marks: small landmark icons, so we never lean on flags ─────────── */

export function AccentMark({ id, size = 22, className = "" }: { id: AccentId; size?: number; className?: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`}>
      {id === "au" && (
        <g {...common}>
          {/* Opera House sails over water */}
          <path d="M3 17.5c1-5 3.5-8.5 8-10-1.3 2.8-1.6 6.4-1.2 10M8.5 17.5c1.2-4.6 3.8-7.6 8-8.6-1.3 2.6-1.5 5.6-1.1 8.6M14.2 17.5c1-3.6 3.4-5.8 6.8-6.4-1 2-1.1 4.2-.8 6.4M2.5 20.5c1.6-1 3.2-1 4.8 0s3.2 1 4.8 0 3.2-1 4.8 0 3.2 1 4.6 0" />
        </g>
      )}
      {id === "uk" && (
        <g {...common}>
          {/* Clock tower */}
          <path d="M9 21V10h6v11M8 10h8M9.5 10 12 3l2.5 7M8 21h8" />
          <circle cx="12" cy="13.6" r="1.8" />
          <path d="M10.5 17.5h3" />
        </g>
      )}
      {id === "us" && (
        <g {...common}>
          {/* Skyscraper and water tower */}
          <path d="M8 21V10.5h6V21M9.5 10.5V7h3v3.5M11 7V3M4 21h16M14 21v-6h4v6" />
          <path d="M15 15v-2.5l1.5-1 1.5 1V15" />
        </g>
      )}
    </svg>
  );
}

/** A coloured disc holding the landmark. */
export function AccentBadge({ id, size = 40, ring = false }: { id: AccentId; size?: number; ring?: boolean }) {
  const bg = INK[id];
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, background: bg, color: id === "au" ? NIGHT : "#fff", boxShadow: ring ? `0 0 0 3px #fff, 0 0 0 5px ${bg}` : undefined }}
      aria-hidden="true"
    >
      <AccentMark id={id} size={Math.round(size * 0.58)} />
    </span>
  );
}
