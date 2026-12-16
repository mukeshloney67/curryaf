"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { LogoMark } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { ButtonLink, Skeleton } from "@/design/ui";
import { useMe } from "@/lib/session";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin", label: "Overview", icon: "progress" },
  { href: "/admin/content", label: "Library", icon: "cards" },
  { href: "/admin/lessons", label: "Lessons", icon: "book" },
  { href: "/admin/learners", label: "Learners", icon: "user" },
  { href: "/admin/payments", label: "Payments", icon: "card" },
  { href: "/admin/messages", label: "Messages", icon: "mail" },
  { href: "/admin/ai", label: "AI", icon: "sparkle" },
];

const on = (path: string, href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

/** The admin panel's frame: sign-in and role check, side navigation on desktop, tabs on phones. */
export function AdminShell({ children }: { children: ReactNode }) {
  const { me, signedIn, loading } = useMe();
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (me && !me.signedIn) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [me, path, router]);

  if (loading || !me || !signedIn)
    return (
      <div className="flex min-h-dvh" aria-busy="true" aria-label="Loading">
        <div className="hidden w-[232px] bg-night lg:block" />
        <div className="flex flex-1 flex-col gap-4 p-8">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-40 w-full rounded-[24px]" />
        </div>
      </div>
    );

  if (!signedIn.isAdmin)
    return (
      <main id="main" className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <LogoMark size={48} />
        <h1 className="display-tight text-[clamp(28px,4vw,40px)]">Admins only</h1>
        <p className="max-w-[44ch] text-night/75">This account doesn&apos;t have admin access. If it should, ask an existing admin to switch it on from Learners.</p>
        <ButtonLink href="/home">Back to CurryAF</ButtonLink>
      </main>
    );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="bg-night text-white lg:sticky lg:top-0 lg:h-dvh">
        <div className="flex items-center gap-3 px-5 py-4 lg:py-6">
          <LogoMark size={30} />
          <span className="font-semibold">CurryAF admin</span>
          <Link href="/home" className="ml-auto inline-flex min-h-10 items-center gap-1 rounded-full px-3 text-[13px] font-semibold text-white/70 hover:bg-white/10 hover:text-white lg:hidden">
            App <Icon name="arrowUpRight" size={14} />
          </Link>
        </div>
        <nav aria-label="Admin" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
          {NAV.map((n) => {
            const active = on(path, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold transition-colors ${active ? "bg-white text-night" : "text-white/70 hover:bg-white/10 hover:text-white"}`}
              >
                <Icon name={n.icon} size={19} /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="absolute bottom-0 hidden w-[232px] flex-col gap-1 p-3 lg:flex">
          <Link href="/home" className="inline-flex min-h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold text-white/70 hover:bg-white/10 hover:text-white">
            <Icon name="arrowLeft" size={19} /> Back to the app
          </Link>
          <p className="truncate px-3 text-[12px] text-white/45">{signedIn.user.email ?? signedIn.user.name}</p>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-[clamp(16px,3vw,40px)] pt-6 pb-20 lg:pt-10">
        {children}
      </main>
    </div>
  );
}

export function AdminTitle({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="display-tight text-[clamp(30px,3.4vw,44px)]">{title}</h1>
        {sub && <p className="mt-1 max-w-[70ch] text-[15px] text-mute">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** A white panel with a heading. */
export function Panel({ title, action, children, className = "" }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[24px] bg-white p-5 ring-1 ring-night/[0.06] ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[17px] font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Page through a list. */
export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-end gap-2 text-sm font-semibold">
      <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 ring-1 ring-night/10 disabled:opacity-40">
        <Icon name="chevronLeft" size={16} /> Previous
      </button>
      <span className="px-2 text-mute tabular">
        {page} of {pages}
      </span>
      <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 ring-1 ring-night/10 disabled:opacity-40">
        Next <Icon name="chevronRight" size={16} />
      </button>
    </nav>
  );
}
