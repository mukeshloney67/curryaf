"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/admin";
import { Sparkle } from "@/components/ui";
import { useAdmin } from "@/lib/admin";

export default function AdminSidebar() {
  const path = usePathname();
  const { waiting, flaggedLeft } = useAdmin();

  const nav: { href: string; label: string; icon: IconName; count?: number }[] = [
    { href: "/admin", label: "Overview", icon: "home" },
    { href: "/admin/questions", label: "Question bank", icon: "bank" },
    { href: "/admin/questions/new", label: "Add a question", icon: "plus" },
    // One import is waiting for review until its flagged questions are dealt with.
    { href: "/admin/import", label: "PDF import", icon: "file", count: flaggedLeft > 0 ? 1 : 0 },
    { href: "/admin/review", label: "Review queue", icon: "check", count: waiting("reports") + waiting("held") },
    { href: "/admin/ai", label: "AI & limits", icon: "spark" },
  ];

  return (
    <aside aria-label="Admin" className="flex max-w-full flex-[1_1_248px] flex-col gap-[22px] bg-ink px-4 py-6 text-white">
      <Link href="/admin" className="flex items-center gap-2.5 px-2 font-display text-2xl font-extrabold tracking-[-0.03em]">
        <Sparkle size={24} fill="#D4FF3F" />
        curryaf
        <span className="rounded-full bg-pink px-2 py-0.5 font-sans text-[11px] font-extrabold tracking-[0.1em] text-ink">ADMIN</span>
      </Link>
      <nav aria-label="Admin sections" className="flex flex-wrap gap-1.5">
        {nav.map((n) => {
          const on = path === n.href;
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-[46px] flex-[1_1_200px] items-center gap-3 rounded-[14px] px-3 text-[15px] font-bold ${on ? "bg-lime text-ink" : "hover:bg-[#26262b]"}`}
            >
              <Icon name={n.icon} size={20} stroke={2.2} />
              <span className="flex-1">{n.label}</span>
              {!!n.count && <span className="rounded-full bg-pink px-2 py-px text-xs font-extrabold text-ink">{n.count}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-2.5 px-2 text-sm text-zinc-400">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-bold text-white">
          <Icon name="external" stroke={2.2} />
          View the live site
        </Link>
        <span>Preview: no sign-in yet, changes stay in this browser.</span>
      </div>
    </aside>
  );
}
