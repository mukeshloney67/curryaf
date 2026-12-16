"use client";

import { useState } from "react";
import { Segmented } from "@/design/ui";

/**
 * One series over time as columns: one hue, 4px rounded tops, square at the baseline, a hairline
 * baseline, a recessive top tick, a tooltip on hover and focus, and a table view with the same numbers.
 */
export function Columns({
  data, label, format = (n) => n.toLocaleString("en-IN"), height = 140, ink = "#7C5CFF",
}: {
  data: { key: string; label: string; value: number }[];
  /** What the numbers are, for screen readers and the table header. */
  label: string;
  format?: (n: number) => string;
  height?: number;
  ink?: string;
}) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  // A clean top tick: the next round number at or above the highest value.
  const step = 10 ** Math.floor(Math.log10(max));
  const top = Math.ceil(max / step) * step;
  const total = data.reduce((a, d) => a + d.value, 0);
  const sparse = (i: number) => i === 0 || i === data.length - 1 || i === Math.floor((data.length - 1) / 2);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm text-mute">
          <span className="font-semibold text-night tabular">{format(total)}</span> in total
        </p>
        <Segmented
          label="Show as"
          size="sm"
          value={view}
          onChange={setView}
          options={[
            { value: "chart", label: "Chart" },
            { value: "table", label: "Table" },
          ]}
        />
      </div>
      {view === "chart" ? (
        <div className="relative" style={{ height: height + 24 }}>
          <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-night/[0.08]" aria-hidden="true">
            <span className="absolute -top-2.5 left-0 bg-white pr-1.5 text-[11px] text-mute tabular">{format(top)}</span>
          </div>
          <div className="absolute inset-x-0 border-t border-night/15" style={{ top: height }} aria-hidden="true" />
          <ol className="absolute inset-x-0 top-0 flex gap-[2px] pl-8" style={{ height }} aria-label={label}>
            {data.map((d, i) => {
              const h = (d.value / top) * height;
              return (
                <li
                  key={d.key}
                  tabIndex={0}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  aria-label={`${d.label}: ${format(d.value)}`}
                  className="relative flex h-full flex-1 items-end justify-center rounded-md outline-none focus-visible:bg-night/[0.05]"
                >
                  {d.value > 0 && (
                    <span className="block w-full max-w-[24px] rounded-t-[4px]" style={{ height: Math.max(2, h), background: ink, opacity: hover === null || hover === i ? 1 : 0.5 }} />
                  )}
                  {hover === i && (
                    <span className="pointer-events-none absolute z-10 -translate-y-2 rounded-xl bg-night px-2.5 py-1.5 text-center text-[12px] whitespace-nowrap text-white shadow-lift" style={{ bottom: Math.max(h, 4) }}>
                      <span className="block text-[14px] font-semibold tabular">{format(d.value)}</span>
                      {d.label}
                    </span>
                  )}
                  {sparse(i) && <span className="absolute -bottom-6 text-[11px] whitespace-nowrap text-mute">{d.label}</span>}
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <div className="max-h-[260px] overflow-y-auto">
          <table className="w-full text-left text-[14px]">
            <caption className="sr-only">{label}</caption>
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-night/10 text-mute">
                <th className="py-1.5 font-semibold">Day</th>
                <th className="py-1.5 text-right font-semibold">{label}</th>
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().map((d) => (
                <tr key={d.key} className="border-b border-night/[0.05]">
                  <td className="py-1.5">{d.label}</td>
                  <td className="py-1.5 text-right tabular">{format(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** "2026-12-16" → "16 Dec". */
export const shortDay = (iso: string) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
