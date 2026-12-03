/** Pieces shared by the admin screens. */
import type { ReactNode } from "react";

const PATHS = {
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  bank: "M4 6h16M4 12h16M4 18h10",
  plus: "M12 5v14M5 12h14",
  file: "M6 3h9l5 5v13H6zM14 3v6h6",
  check: "M4 12l5 5L20 6",
  spark: "M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z",
  upload: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5",
  timer: "M12 8v5l3 2M9 3h6M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z",
  mail: "M3 6h18v12H3zM3 6l9 7 9-7",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18, stroke = 2.4 }: { name: IconName; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={PATHS[name]} />
    </svg>
  );
}

export const MAIN = "flex min-w-0 flex-[999_1_640px] flex-col px-[clamp(16px,3.5vw,48px)] pt-8 pb-16";
export const CARD = "rounded-[26px] border-[2.5px] border-ink bg-white";
export const H2 = "font-display text-[28px] font-extrabold tracking-[-0.04em]";
export const FIELD = "min-h-12 w-full min-w-0 rounded-[14px] border-[2.5px] border-ink bg-white px-3.5 text-[15px] font-semibold tracking-normal text-ink focus:outline-3 focus:outline-offset-2 focus:outline-electric";
export const LABEL = "flex flex-col gap-1.5 text-[13px] font-extrabold tracking-[0.06em]";
export const PILL = "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-[2.5px] border-ink px-5 text-[15px] font-extrabold disabled:cursor-default disabled:opacity-50";
export const TAG = "rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold tracking-[0.08em]";

/** A filter or choice pill that turns black when picked. */
export const chip = (on: boolean) =>
  `min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-3.5 text-sm font-extrabold ${on ? "bg-ink text-white" : "bg-white"}`;

export function Kicker({ children }: { children: ReactNode }) {
  return <span className="self-start rounded-full bg-ink px-3 py-[5px] text-xs font-extrabold tracking-[0.12em] text-lime">{children}</span>;
}

export function Title({ children }: { children: ReactNode }) {
  return <h1 className="font-display text-[clamp(48px,6vw,84px)] leading-[0.9] font-extrabold tracking-[-0.06em]">{children}</h1>;
}

export function Accent({ children }: { children: ReactNode }) {
  return <span className="font-serif font-normal tracking-[-0.01em] italic">{children}</span>;
}

export function Lede({ children }: { children: ReactNode }) {
  return <p className="max-w-[640px] text-[17px] leading-normal font-semibold text-zinc-700">{children}</p>;
}
