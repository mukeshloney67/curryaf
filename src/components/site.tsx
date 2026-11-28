import Link from "next/link";
import type { ReactNode } from "react";
import ProfileAvatar from "./ProfileAvatar";
import { Logo } from "./ui";

export const NAV_ITEMS = [
  { label: "Current Affairs", href: "/current-affairs" },
  { label: "J&K GK", href: "/jk-gk" },
  { label: "Static GK", href: "/static-gk" },
  { label: "Mock Tests", href: "/mock-tests" },
  { label: "District League", href: "/league" },
];

export function NavLinks({ active }: { active?: string }) {
  // Pricing only shows in the bar while you're on it, as in the design.
  const items = active === "Pricing" ? [...NAV_ITEMS, { label: "Pricing", href: "/pricing" }] : NAV_ITEMS;
  return (
    <div className="flex flex-wrap gap-x-[26px] gap-y-1.5 text-[15px] font-semibold">
      {items.map((item) => {
        const on = item.label === active;
        return (
          <Link key={item.label} href={item.href} aria-current={on ? "page" : undefined} className={on ? "text-lime" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

/** Black top bar used on inner pages. */
export function SiteNav({ active }: { active?: string }) {
  return (
    <div className="bg-ink text-white">
      <nav aria-label="Main" className="nav-links page-wrap flex flex-wrap items-center justify-between gap-4 py-[18px]">
        <Logo size={24} />
        <NavLinks active={active} />
        <Link href="/signup" className="flex min-h-11 items-center rounded-full bg-lime px-5 font-display text-base font-extrabold text-ink">
          start free
        </Link>
      </nav>
    </div>
  );
}

export function SiteFooter({ bordered = false, extra }: { bordered?: boolean; extra?: ReactNode }) {
  return (
    <footer className={`bg-ink text-zinc-400 ${bordered ? "border-t-[1.5px] border-zinc-800" : ""}`}>
      <div className="page-wrap flex flex-wrap justify-between gap-4 py-9 text-sm">
        <Link href="/" className="font-display text-[22px] font-extrabold text-white">curryaf</Link>
        <span>Made in Jammu &amp; Kashmir · Not affiliated with JKSSB{extra && <> · {extra}</>}</span>
      </div>
    </footer>
  );
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    // Raised above the giant page headlines, whose boxes overlap this line and would swallow the clicks.
    <nav aria-label="Breadcrumb" className="relative z-10 text-sm font-bold">
      {items.map((it, i) => (
        <span key={it.label}>
          {i > 0 && <span aria-hidden="true"> / </span>}
          {it.href ? (
            <Link href={it.href} className="underline underline-offset-[3px]">
              {it.label}
            </Link>
          ) : (
            it.label
          )}
        </span>
      ))}
    </nav>
  );
}

const APP_NAV = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "My stats", href: "/stats" },
  { label: "Saved", href: "/saved" },
  { label: "Profile", href: "/profile" },
];

/** Dark top bar for logged-in pages (dashboard area). */
export function AppNav({ active, avatarColor }: { active?: string; avatarColor?: string }) {
  return (
    <nav aria-label="Main" className="nav-links page-wrap flex flex-wrap items-center justify-between gap-4 border-b-[1.5px] border-zinc-800 py-[18px] text-white">
      <Logo size={24} />
      <div className="flex flex-wrap gap-x-[26px] gap-y-1.5 text-[15px] font-semibold">
        {APP_NAV.map((item) => {
          const on = item.label === active;
          return (
            <Link key={item.label} href={item.href} aria-current={on ? "page" : undefined} className={on ? "text-lime" : undefined}>
              {item.label}
            </Link>
          );
        })}
      </div>
      <ProfileAvatar color={avatarColor} />
    </nav>
  );
}
