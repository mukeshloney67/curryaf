"use client";

import Link from "next/link";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { useId, useRef, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";
import { give, RollText } from "./kinetic";

/* ── Buttons ───────────────────────────────────────────────────────────────
   Tactile: every solid button stands on a coloured ledge and presses down into it. */

export type BtnVariant = "primary" | "accent" | "light" | "soft" | "ghost" | "danger";
export type BtnSize = "sm" | "md" | "lg" | "xl";

const SIZE: Record<BtnSize, string> = {
  sm: "min-h-10 px-4 text-sm gap-1.5 rounded-full",
  md: "min-h-12 px-5 text-[15px] gap-2 rounded-full",
  lg: "min-h-14 px-7 text-[17px] gap-2.5 rounded-full",
  xl: "min-h-16 px-8 text-lg gap-3 rounded-full",
};
const VARIANT: Record<BtnVariant, string> = {
  primary: "bg-night text-white [--ledge:var(--primary-ledge,#7C5CFF)]",
  accent: "bg-accent text-on-accent [--ledge:var(--accent-deep)]",
  light: "bg-white text-night ring-2 ring-inset ring-night [--ledge:#17132B]",
  soft: "bg-accent-tint text-accent-deep [--ledge:var(--accent-soft)]",
  ghost: "text-night hover:bg-night/[0.06]",
  danger: "bg-bad text-white [--ledge:#7d1235]",
};
const LEDGE = "shadow-[0_4px_0_0_var(--ledge)] hover:-translate-y-px hover:shadow-[0_5px_0_0_var(--ledge)] active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--ledge)] disabled:translate-y-0 disabled:shadow-none";

export function btn({ variant = "primary", size = "md", block = false, className = "" }: { variant?: BtnVariant; size?: BtnSize; block?: boolean; className?: string } = {}) {
  return [
    "group/btn relative inline-flex select-none items-center justify-center font-semibold tracking-[-0.01em] whitespace-nowrap",
    "transition-[transform,box-shadow,background-color,color,opacity] duration-150 ease-out disabled:opacity-45",
    SIZE[size],
    VARIANT[variant],
    variant !== "ghost" ? LEDGE : "",
    block ? "w-full" : "",
    className,
  ].join(" ");
}

type BtnOwn = { variant?: BtnVariant; size?: BtnSize; block?: boolean; icon?: IconName; iconRight?: IconName };

/** Plain-text button labels get the portfolio's letter roll on hover; anything else renders as is. */
const label = (children: ReactNode) => (typeof children === "string" ? <RollText text={children} /> : children);
/** Trailing arrows lean forward on hover. */
const NUDGE = "transition-transform duration-300 ease-[cubic-bezier(.215,.61,.355,1)] group-hover/btn:translate-x-[3px]";

export function Button({ variant, size, block, icon, iconRight, className, children, type = "button", ...rest }: BtnOwn & ComponentProps<"button">) {
  const s = size === "sm" ? 16 : size === "xl" ? 22 : 19;
  return (
    <button type={type} className={btn({ variant, size, block, className })} {...rest}>
      {icon && <Icon name={icon} size={s} />}
      {label(children)}
      {iconRight && <Icon name={iconRight} size={s} className={NUDGE} />}
    </button>
  );
}

export function ButtonLink({ variant, size, block, icon, iconRight, className, children, ...rest }: BtnOwn & ComponentProps<typeof Link>) {
  const s = size === "sm" ? 16 : size === "xl" ? 22 : 19;
  return (
    <Link className={btn({ variant, size, block, className })} {...rest}>
      {icon && <Icon name={icon} size={s} />}
      {label(children)}
      {iconRight && <Icon name={iconRight} size={s} className={NUDGE} />}
    </Link>
  );
}

/** Round icon-only button. `label` is required for screen readers. */
export function IconButton({
  icon,
  label,
  size = 44,
  variant = "ghost",
  className = "",
  iconSize,
  ...rest
}: { icon: IconName; label: string; size?: number; variant?: "ghost" | "light" | "primary" | "accent" | "soft"; iconSize?: number } & Omit<ComponentProps<"button">, "children">) {
  const look = {
    ghost: "text-night hover:bg-night/[0.07]",
    light: "bg-white text-night ring-2 ring-inset ring-night/10 hover:ring-night/25",
    primary: "bg-night text-white hover:bg-night-soft",
    accent: "bg-accent text-on-accent",
    soft: "bg-accent-tint text-accent-deep",
  }[variant];
  return (
    <button type="button" aria-label={label} title={label} className={`inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${look} ${className}`} style={{ width: size, height: size }} {...rest}>
      <Icon name={icon} size={iconSize ?? Math.round(size * 0.46)} />
    </button>
  );
}

/* ── Chips and tags ─────────────────────────────────────────────────────── */

export function Chip({ on, children, className = "", ...rest }: { on?: boolean } & ComponentProps<"button">) {
  return (
    <motion.button
      {...give}
      type="button"
      aria-pressed={on}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ${
        on ? "bg-night text-white" : "bg-white text-night ring-1 ring-inset ring-night/12 hover:ring-night/30"
      } ${className}`}
      {...(rest as HTMLMotionProps<"button">)}
    >
      {children}
    </motion.button>
  );
}

export function Tag({ children, tone = "mist", className = "", icon }: { children: ReactNode; tone?: "mist" | "accent" | "soft" | "night" | "good" | "bad" | "warn" | "aura" | "flame" | "white"; className?: string; icon?: IconName }) {
  const t = {
    mist: "bg-mist text-mute",
    accent: "bg-accent text-on-accent",
    soft: "bg-accent-tint text-accent-deep",
    night: "bg-night text-white",
    good: "bg-good-tint text-good",
    bad: "bg-bad-tint text-bad",
    warn: "bg-warn-tint text-warn",
    aura: "bg-aura-tint text-aura-deep",
    flame: "bg-flame-tint text-[#a83f00]",
    white: "bg-white text-night",
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${t} ${className}`}>
      {icon && <Icon name={icon} size={13} stroke={2.4} />}
      {children}
    </span>
  );
}

/** Marks numbers and people in the design as made up for the prototype. */
export function DemoTag({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border border-dashed border-current px-2 py-0.5 text-[11px] font-semibold opacity-70 ${className}`} title="Demonstration data for the design prototype">
      Example data
    </span>
  );
}

/* ── Progress ───────────────────────────────────────────────────────────── */

export function ProgressRing({
  value,
  size = 64,
  stroke = 8,
  color = "var(--accent)",
  track = "rgb(23 19 43 / 0.09)",
  children,
  label,
  delay = 0,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
  label?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role={label ? "img" : undefined} aria-label={label}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: reduce ? v : 0 }}
          animate={{ pathLength: v }}
          transition={{ type: "spring", stiffness: 60, damping: 18, delay }}
          style={{ opacity: v === 0 ? 0 : 1 }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

export function ProgressBar({ value, className = "", color = "bg-accent", track = "bg-night/[0.08]", height = 10, label }: { value: number; className?: string; color?: string; track?: string; height?: number; label?: string }) {
  const reduce = useReducedMotion();
  const v = Math.max(0, Math.min(1, value));
  return (
    <div
      className={`relative w-full overflow-hidden rounded-full ${track} ${className}`}
      style={{ height }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      aria-label={label}
    >
      <motion.div
        className={`h-full rounded-full ${color}`}
        initial={{ width: reduce ? `${v * 100}%` : 0 }}
        animate={{ width: `${v * 100}%` }}
        transition={{ type: "spring", stiffness: 70, damping: 20 }}
      />
    </div>
  );
}

/* ── Segmented control (radio group with a sliding indicator) ─────────────── */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "md",
  className = "",
  indicatorClass = "bg-night",
  activeText = "text-white",
  render,
}: {
  options: { value: T; label: ReactNode; ariaLabel?: string; style?: CSSProperties }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  indicatorClass?: string;
  activeText?: string;
  render?: (o: { value: T; label: ReactNode }, on: boolean) => ReactNode;
}) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = options.findIndex((o) => o.value === value);
  const h = size === "sm" ? "min-h-9 px-3 text-[13px]" : size === "lg" ? "min-h-14 px-5 text-base" : "min-h-11 px-4 text-sm";
  const onKey = (e: KeyboardEvent) => {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const n = (idx + dir + options.length) % options.length;
    onChange(options[n].value);
    refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKey} className={`relative inline-flex rounded-full bg-white p-1 ring-1 ring-inset ring-night/10 ${className}`}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.ariaLabel}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`relative flex flex-1 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors duration-200 ${h} ${on ? activeText : "text-night/70 hover:text-night"}`}
            style={o.style}
          >
            {on && <motion.span layoutId={`seg-${id}`} className={`absolute inset-0 rounded-full ${indicatorClass}`} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative flex items-center gap-2">{render ? render(o, on) : o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ── Switch ─────────────────────────────────────────────────────────────── */

export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-[15px] font-semibold">
          {label}
        </label>
        {description && <p className="mt-0.5 text-sm text-mute">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors duration-200 ${checked ? "bg-good" : "bg-night/20"}`}
      >
        <motion.span layout className="size-6 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)]" style={{ marginLeft: checked ? "auto" : 0 }} transition={{ type: "spring", stiffness: 700, damping: 35 }} />
      </button>
    </div>
  );
}

/* ── Text field ─────────────────────────────────────────────────────────── */

export function Field({ label, hint, error, className = "", ...rest }: { label: string; hint?: string; error?: string } & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
        className={`min-h-13 w-full rounded-control bg-white px-4 text-base text-night ring-2 ring-inset outline-none transition-shadow placeholder:text-faint focus:ring-night ${error ? "ring-bad" : "ring-night/12"}`}
        {...rest}
      />
      {error ? (
        <p id={`${id}-e`} className="flex items-center gap-1.5 text-sm font-medium text-bad">
          <Icon name="info" size={16} />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-h`} className="text-sm text-mute">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/* ── Skeleton ───────────────────────────────────────────────────────────── */

export function Skeleton({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden="true" className={`skeleton rounded-control ${className}`} style={style} />;
}

/* ── Section heading used inside the app ───────────────────────────────── */

export function SectionHead({ title, action, sub, as: H = "h2" }: { title: ReactNode; action?: ReactNode; sub?: ReactNode; as?: "h2" | "h3" }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <H className="display-tight text-[clamp(22px,2.4vw,28px)]">{title}</H>
        {sub && <p className="mt-1 text-[15px] text-mute">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function TextLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline decoration-2 underline-offset-4 hover:decoration-accent ${className}`}>
      {children}
    </Link>
  );
}
