"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { DemoTag } from "@/design/ui";
import { KineticText } from "@/design/kinetic";

const TABS = [
  { href: "/progress", label: "Overview" },
  { href: "/achievements", label: "Achievements" },
  { href: "/leaderboard", label: "League" },
];

/** Title and section tabs shared by the progress pages. */
export function ProgressHeader({ title, sub, demo = true, children }: { title: string; sub?: ReactNode; demo?: boolean; children?: ReactNode }) {
  const path = usePathname();
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <KineticText key={title} as="h1" trigger="mount" pace="title" text={title} className="display text-[clamp(36px,8.5vw,80px)]" />
          {sub && <p className="mt-2 max-w-[56ch] text-[17px] text-night/75">{sub}</p>}
        </div>
        <div className="flex items-center gap-3">
          {children}
          {demo && <DemoTag />}
        </div>
      </div>
      <nav aria-label="Progress sections" className="mt-6 -mx-1 flex gap-1 overflow-x-auto border-b border-night/10 px-1">
        {TABS.map((t) => {
          const on = path === t.href;
          return (
            <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={`relative inline-flex min-h-12 items-center px-4 text-[16px] font-semibold whitespace-nowrap ${on ? "text-night" : "text-night/55 hover:text-night"}`}>
              {t.label}
              {on && <motion.span layoutId="progress-tab" className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-night" />}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
