import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

/* ── Icons ─────────────────────────────────────────────────────────── */

export function Sparkle({ size = 24, fill = "currentColor" }: { size?: number; fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} aria-hidden="true">
      <path d="M12 1l2.6 7.4L22 11l-7.4 2.6L12 21l-2.6-7.4L2 11l7.4-2.6z" />
    </svg>
  );
}

export function Flame({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2c1.2 3.4 4.8 5.2 4.8 10.4A4.8 4.8 0 0 1 7.2 12.4c0-2.3 1.2-3.5 2.4-4.6 0 2.3 1.2 3.5 2.4 3.5 0-3.5-1.2-5.8 0-9.3z" />
    </svg>
  );
}

export function ArrowUpRight({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 17L17 7M8 7h9v9" />
    </svg>
  );
}

export function ArrowRight({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function Check({ size = 22, label }: { size?: number; label?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#0B0B0F" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

export function Cross({ size = 22, label }: { size?: number; label?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/** Round black/lime chip holding an arrow, used at the end of every CTA pill. */
export function ArrowCircle({
  size = 46,
  bg = "#0B0B0F",
  color = "#D4FF3F",
  icon = "up-right",
}: {
  size?: number;
  bg?: string;
  color?: string;
  icon?: "up-right" | "right";
}) {
  const s = Math.round(size * 0.47);
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size, background: bg, color }}>
      {icon === "right" ? <ArrowRight size={s} /> : <ArrowUpRight size={s} />}
    </span>
  );
}

/* ── Brand ─────────────────────────────────────────────────────────── */

export function Logo({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2 font-display font-extrabold tracking-[-0.02em] ${className}`} style={{ fontSize: size }}>
      <Sparkle size={size} fill="#D4FF3F" />
      curryaf
    </Link>
  );
}

const MOUTHS = {
  smile: "M43 58 Q50 65 57 58",
  grin: "M43 58 Q50 66 57 58",
  big: "M41 57 Q50 68 59 57",
  small: "M43 58 Q50 64 57 58",
  sad: "M43 62 Q50 56 57 62",
  smirk: "M42 60 Q50 66 58 59",
  confused: "M43 61 L48 59 L52 62 L57 60",
} as const;

export type ChinuMood = keyof typeof MOUTHS;

/** Chinu, the Chinar-leaf mascot. `outline` sets the stem/edge colour (white on dark pages). */
export function Chinu({
  width = 96,
  fill = "#FF6A2B",
  mood = "smile",
  outline = "#0B0B0F",
  shades = false,
  label = "Chinu, the Chinar leaf mascot",
  className = "",
  style,
  decorative = false,
}: {
  width?: number;
  fill?: string;
  mood?: ChinuMood;
  outline?: string;
  shades?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
  decorative?: boolean;
}) {
  const edge = outline === "#0B0B0F" ? 4.5 : 4;
  // The confused face looks in two directions at once.
  const pupils = mood === "confused" ? [[41, 45.5], [60, 49]] : [[43.5, 48], [59.5, 48]];
  return (
    <svg
      width={width}
      height={Math.round((width * 110) / 100)}
      viewBox="0 0 100 110"
      className={className}
      style={style}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
    >
      <path d="M50 74 L50 104" stroke={outline} strokeWidth={6} strokeLinecap="round" />
      <path d="M50 6 L64.1 30.6 L91.8 36.4 L72.8 57.4 L75.9 85.6 L50 74 L24.1 85.6 L27.2 57.4 L8.2 36.4 L35.9 30.6 Z" fill={fill} stroke={outline} strokeWidth={edge} strokeLinejoin="round" />
      {shades ? (
        <>
          <path d="M33 42 H67" stroke="#0B0B0F" strokeWidth={3} strokeLinecap="round" />
          <rect x="33" y="41" width="15" height="11" rx="4" fill="#0B0B0F" />
          <rect x="52" y="41" width="15" height="11" rx="4" fill="#0B0B0F" />
          <path d="M36 44 L40 44 M55 44 L59 44" stroke="#D4FF3F" strokeWidth={2} strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="42" cy="47" r="6" fill="#FFFFFF" stroke="#0B0B0F" strokeWidth={2.5} />
          <circle cx={pupils[0][0]} cy={pupils[0][1]} r="2.6" fill="#0B0B0F" />
          <circle cx="58" cy="47" r="6" fill="#FFFFFF" stroke="#0B0B0F" strokeWidth={2.5} />
          <circle cx={pupils[1][0]} cy={pupils[1][1]} r="2.6" fill="#0B0B0F" />
        </>
      )}
      <path d={MOUTHS[mood]} fill="none" stroke="#0B0B0F" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Decoration ────────────────────────────────────────────────────── */

/** Film-grain overlay. `light` makes white grain for dark backgrounds. */
export function Grain({ id, opacity = 0.2, light = false }: { id: string; opacity?: number; light?: boolean }) {
  const matrix = light
    ? "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.8 0"
    : "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.7 0";
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" style={{ opacity, mixBlendMode: light ? undefined : "multiply" }}>
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency={light ? 0.85 : 0.9} numOctaves={2} stitchTiles="stitch" />
        <feColorMatrix values={matrix} />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
}

function burstPoints(spikes: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

/** Spinning starburst sticker with text in the middle. */
export function Burst({
  size = 120,
  fill = "#FF6A2B",
  stroke = "#0B0B0F",
  strokeWidth = 3,
  spikes = 14,
  inner = 38,
  tilt = -10,
  className = "",
  style,
  children,
}: {
  size?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  spikes?: number;
  inner?: number;
  tilt?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size, ...style }}>
      <svg className="anim-spin absolute inset-0" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <polygon points={burstPoints(spikes, 48, inner)} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-ink" style={{ transform: `rotate(${tilt}deg)` }}>
        {children}
      </div>
    </div>
  );
}

/** Text that scrolls forever. Content is doubled so the loop is seamless. */
export function Marquee({ text, direction = "left", className = "" }: { text: string; direction?: "left" | "right"; className?: string }) {
  return (
    <div className={`${direction === "left" ? "anim-marquee-left" : "anim-marquee-right"} whitespace-nowrap ${className}`}>
      <span className="pr-6">{text}</span>
      <span className="pr-6">{text}</span>
    </div>
  );
}
