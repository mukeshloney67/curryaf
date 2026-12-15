import type { ReactNode } from "react";

/** A simple phone frame for showing app screens on marketing pages. */
export function Phone({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div className={`relative mx-auto w-[300px] max-w-full rounded-[48px] bg-night p-[10px] shadow-float ${className}`} role={label ? "img" : undefined} aria-label={label}>
      <div className="relative h-[600px] overflow-hidden rounded-[38px] bg-paper">
        <div className="flex h-9 items-center justify-between px-6 pt-1 text-[11px] font-semibold" aria-hidden="true">
          <span>9:41</span>
          <span className="h-[22px] w-[86px] rounded-full bg-night" />
          <span className="flex gap-1">
            <span className="h-2.5 w-4 rounded-sm bg-night/80" />
          </span>
        </div>
        <div className="h-[calc(100%-36px)]">{children}</div>
      </div>
    </div>
  );
}
