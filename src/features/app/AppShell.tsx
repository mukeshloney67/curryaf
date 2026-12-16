"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge, Logo, LogoMark, Mascot } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Sheet } from "@/design/overlay";
import { Popover } from "@/design/popover";
import { Button, ButtonLink, ProgressBar, ProgressRing, Skeleton } from "@/design/ui";
import { LEARNER, NOTIFICATIONS, TRACKS } from "@/mock/learning";
import { setProto, signInDemo, signOutDemo, useHydrated, useProto } from "@/prototype/store";
import { AuraLevel, WeekDots } from "../progress/widgets";
import { useAppAccent } from "./accent";
import { give, RollText } from "@/design/kinetic";

const PAGES: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/home", label: "Home", icon: "home", match: (p) => p === "/home" },
  { href: "/practice", label: "Practice", icon: "practice", match: (p) => p.startsWith("/practice") || p.startsWith("/challenges") || p.startsWith("/revision") },
  { href: "/progress", label: "Progress", icon: "progress", match: (p) => ["/progress", "/achievements", "/leaderboard"].some((x) => p.startsWith(x)) },
];

export function trackPct(id: AccentId, fresh: boolean) {
  return fresh ? 0 : TRACKS[id].done / TRACKS[id].total;
}

/* ── Accent switcher (desktop) ─────────────────────────────────────────── */

function AccentBar({ current }: { current: AccentId }) {
  const s = useProto();
  const router = useRouter();
  return (
    <nav aria-label="Accents" className="flex items-center rounded-full bg-white p-1 ring-1 ring-inset ring-night/10">
      {ACCENT_ORDER.map((id) => {
        const on = id === current;
        const A = ACCENTS[id];
        const pct = trackPct(id, s.fresh);
        return (
          <Link
            key={id}
            href={A.href}
            data-accent={id}
            aria-current={on ? "page" : undefined}
            onClick={() => setProto({ accent: id })}
            onMouseEnter={() => router.prefetch(A.href)}
            className={`group relative flex min-h-11 items-center gap-2 rounded-full py-1 pr-4 pl-1 transition-colors ${on ? "text-on-accent" : "text-night/75 hover:text-night"}`}
          >
            {on && <motion.span layoutId="accent-ink" className="absolute inset-0 rounded-full bg-accent" transition={{ type: "spring", stiffness: 480, damping: 36 }} />}
            <span className="relative">
              <ProgressRing value={pct} size={36} stroke={3} color={on ? "currentColor" : A.ink} track={on ? "rgb(255 255 255 / .3)" : "rgb(23 19 43 / .08)"} label={`${A.long}: ${Math.round(pct * 100)}% of the path`}>
                <AccentBadge id={id} size={26} />
              </ProgressRing>
            </span>
            <span className={`voice relative leading-none ${id === "us" ? "text-[19px]" : id === "au" ? "text-[14px]" : "text-[17px]"}`}>{A.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/* ── Header chips ──────────────────────────────────────────────────────── */

function StreakButton({ compact = false }: { compact?: boolean }) {
  const s = useProto();
  const n = s.fresh ? 0 : LEARNER.streak;
  return (
    <Popover
      label="Your streak"
      align={compact ? "center" : "right"}
      width={320}
      trigger={({ toggle, props }) => (
        <button type="button" onClick={toggle} {...props} aria-label={`${n}-day streak`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-bold text-[#a83f00] tabular hover:bg-flame-tint">
          <Icon name="flame" size={22} className={n ? "text-flame" : "text-faint"} />
          {n}
        </button>
      )}
    >
      <div className="p-3">
        <p className="text-lg font-semibold">{n ? `${n}-day streak` : "Start a streak today"}</p>
        <p className="mt-1 text-sm text-mute">{n ? `Best: ${LEARNER.bestStreak} days. ${LEARNER.freezes} streak freezes ready.` : "Finish one lesson to light the flame."}</p>
        <div className="mt-4">
          <WeekDots week={s.fresh ? [0, 0, 0, 0, 0, 0, 0] : LEARNER.week} goal={s.minutes} />
        </div>
      </div>
    </Popover>
  );
}

function DailyButton() {
  const s = useProto();
  const done = s.fresh ? 0 : LEARNER.todayMinutes;
  const goal = s.minutes;
  return (
    <Link href="/challenges" className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-night py-1 pr-4 pl-1 text-[15px] font-semibold whitespace-nowrap text-white shadow-[0_3px_0_0_var(--primary-ledge)] transition active:translate-y-0.5 active:shadow-[0_1px_0_0_var(--primary-ledge)]">
      <ProgressRing value={Math.min(1, done / goal)} size={36} stroke={3.5} color="#FFBE0B" track="rgb(255 255 255 / .2)" label={`${done} of ${goal} minutes today`}>
        <Icon name="play" size={13} />
      </ProgressRing>
      <span className="xl:hidden">Daily</span>
      <span className="hidden xl:inline">Daily practice</span>
    </Link>
  );
}

function Bell() {
  const s = useProto();
  const unread = !s.readNotifications && !s.fresh;
  const list = s.fresh ? [] : NOTIFICATIONS;
  return (
    <Popover
      label="Notifications"
      width={380}
      trigger={({ toggle, props }) => (
        <button type="button" onClick={toggle} {...props} aria-label={unread ? "Notifications, 4 new" : "Notifications"} className="relative inline-flex size-11 items-center justify-center rounded-full hover:bg-night/[0.06]">
          <Icon name="bell" size={22} />
          {unread && <span className="absolute top-2 right-2.5 size-2.5 rounded-full bg-bad ring-2 ring-paper" />}
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between px-3 pt-2 pb-1">
            <p className="font-semibold">Notifications</p>
            {unread && (
              <button type="button" className="min-h-9 rounded-full px-3 text-sm font-semibold text-aura-deep hover:bg-aura-tint" onClick={() => setProto({ readNotifications: true })}>
                Mark all read
              </button>
            )}
          </div>
          {list.length ? <NotificationList list={list} unread={unread} /> : <p className="px-3 py-6 text-center text-sm text-mute">Nothing yet. Reminders and wins will show up here.</p>}
          <Link href="/notifications" onClick={close} className="mt-1 flex min-h-11 items-center justify-center rounded-2xl text-sm font-semibold hover:bg-night/[0.05]">
            See all
          </Link>
        </div>
      )}
    </Popover>
  );
}

const NTONE: Record<string, string> = { flame: "bg-flame-tint text-flame", aura: "bg-aura-tint text-aura", au: "bg-au-tint text-au-deep", uk: "bg-uk-tint text-uk", us: "bg-us-tint text-us" };

export function NotificationList({ list, unread }: { list: typeof NOTIFICATIONS; unread: boolean }) {
  return (
    <ul className="flex flex-col">
      {list.map((n, i) => (
        <li key={n.id} className="flex gap-3 rounded-2xl p-3 hover:bg-night/[0.03]">
          <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full ${NTONE[n.tone]}`}>
            <Icon name={n.icon} size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold leading-snug">{n.title}</p>
            <p className="text-sm text-mute">{n.body}</p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span className="text-xs text-faint">{n.when}</span>
            {unread && i < 2 && <span className="size-2 rounded-full bg-aura" aria-label="Unread" />}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Avatar({ size = 40 }: { size?: number }) {
  const s = useProto();
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center rounded-full bg-aura font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">
      {s.name[0]?.toUpperCase()}
      {s.plan === "plus" && (
        <span className="absolute -right-1 -bottom-1 inline-flex size-[18px] items-center justify-center rounded-full bg-au text-night ring-2 ring-paper">
          <Icon name="crown" size={11} />
        </span>
      )}
    </span>
  );
}

const MENU: { href: string; label: string; icon: IconName }[] = [
  { href: "/me", label: "Profile", icon: "user" },
  { href: "/words", label: "Saved words", icon: "bookmark" },
  { href: "/achievements", label: "Achievements", icon: "trophy" },
  { href: "/settings", label: "Settings", icon: "settings" },
  { href: "/subscription", label: "Subscription", icon: "crown" },
];

function AccountMenu() {
  const s = useProto();
  const router = useRouter();
  return (
    <Popover
      label="Account"
      menu
      width={280}
      trigger={({ toggle, props }) => (
        <button type="button" onClick={toggle} {...props} aria-label="Account menu" className="rounded-full ring-offset-2 ring-offset-paper hover:ring-2 hover:ring-night/15">
          <Avatar />
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center gap-3 p-3">
            <Avatar size={44} />
            <div className="min-w-0">
              <p className="truncate font-semibold">{s.name}</p>
              <p className="text-sm text-mute">{s.plan === "plus" ? "CurryAF Plus" : "Free plan"}</p>
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          {MENU.map((m) => (
            <Link key={m.href} href={m.href} role="menuitem" onClick={close} className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium hover:bg-night/[0.05] focus-visible:bg-night/[0.05]">
              <Icon name={m.icon} size={19} className="text-mute" /> {m.label}
            </Link>
          ))}
          <div className="my-1 h-px bg-line" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              signOutDemo();
              router.push("/");
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-[15px] font-medium hover:bg-night/[0.05]"
          >
            <Icon name="logout" size={19} className="text-mute" /> Log out
          </button>
        </div>
      )}
    </Popover>
  );
}

/* ── Accent sheet (mobile) ─────────────────────────────────────────────── */

export function AccentSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const current = useAppAccent();
  const s = useProto();
  const router = useRouter();
  return (
    <Sheet open={open} onClose={onClose} title="Switch accent" description="Each accent keeps its own path. Your streak and Aura carry across.">
      <ul className="flex flex-col gap-3">
        {ACCENT_ORDER.map((id) => {
          const A = ACCENTS[id];
          const on = id === current;
          const pct = trackPct(id, s.fresh);
          return (
            <li key={id} data-accent={id}>
              <button
                type="button"
                onClick={() => {
                  setProto({ accent: id });
                  onClose();
                  router.push(A.href);
                }}
                aria-current={on ? "true" : undefined}
                className={`flex w-full items-center gap-4 rounded-[24px] p-4 text-left transition ${on ? "bg-accent text-on-accent" : "bg-white ring-1 ring-night/[0.08] hover:ring-night/20"}`}
              >
                <AccentBadge id={id} size={52} ring={on} />
                <span className="min-w-0 flex-1">
                  <span className={`voice block leading-tight ${id === "us" ? "text-[28px]" : id === "au" ? "text-[21px]" : "text-[25px]"}`}>{A.long}</span>
                  <span className={`mt-1.5 flex items-center gap-2 text-[13px] font-semibold ${on ? "" : "text-mute"}`}>
                    <ProgressBar value={pct} height={6} className="max-w-[120px]" color={on ? "bg-white" : "bg-accent"} track={on ? "bg-white/30" : "bg-night/[0.08]"} label={`${A.long} progress`} />
                    {Math.round(pct * 100)}%
                  </span>
                </span>
                {on ? <Icon name="check" size={22} /> : <Icon name="chevronRight" size={22} className="text-mute" />}
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

/* ── Gates ─────────────────────────────────────────────────────────────── */

function ShellSkeleton() {
  return (
    <div className="min-h-dvh" aria-busy="true" aria-label="Loading">
      <div className="flex h-[72px] items-center gap-4 border-b border-line px-6">
        <LogoMark size={32} />
        <Skeleton className="h-10 w-[360px] max-lg:hidden" />
        <Skeleton className="ml-auto size-10 rounded-full" />
      </div>
      <div className="shell flex flex-col gap-5 py-10">
        <Skeleton className="h-12 w-2/3 max-w-[480px]" />
        <Skeleton className="h-56 w-full rounded-[32px]" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-44 rounded-[28px]" />
          <Skeleton className="h-44 rounded-[28px]" />
          <Skeleton className="h-44 rounded-[28px]" />
        </div>
      </div>
    </div>
  );
}

function SignedOutGate() {
  const router = useRouter();
  const path = usePathname();
  return (
    <main id="main" className="flex min-h-dvh flex-col">
      <header className="shell-wide flex h-[72px] items-center">
        <Logo />
      </header>
      <div className="shell flex flex-1 flex-col items-center justify-center gap-5 pb-20 text-center">
        <Mascot mood="calm" size={150} bob />
        <h1 className="display-tight text-[clamp(32px,4.4vw,52px)]">You&apos;re signed out</h1>
        <p className="max-w-[46ch] text-[17px] leading-relaxed text-night/75">This part of the prototype shows the signed-in app. Pick a demo learner to look around. No real account is used.</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <Button
            size="lg"
            onClick={() => {
              signInDemo({ fresh: false });
              router.refresh();
            }}
          >
            Continue as Maya (returning)
          </Button>
          <Button
            size="lg"
            variant="light"
            onClick={() => {
              signInDemo({ fresh: true });
              router.push(path === "/home" ? "/onboarding" : path);
            }}
          >
            New learner
          </Button>
        </div>
        <Link href="/login" className="mt-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">
          Go to the log in screen
        </Link>
      </div>
    </main>
  );
}

/** Shows a skeleton until the saved session loads, then the signed-out screen or the page. */
export function AuthGate({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const s = useProto();
  if (!hydrated) return <ShellSkeleton />;
  if (!s.signedIn) return <SignedOutGate />;
  return <>{children}</>;
}

/* ── Shell ─────────────────────────────────────────────────────────────── */

export function AppShell({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const s = useProto();
  const path = usePathname();
  const accent = useAppAccent();
  const [sheet, setSheet] = useState(false);

  if (!hydrated) return <ShellSkeleton />;
  if (!s.signedIn) return <SignedOutGate />;

  const tabs: { href?: string; label: string; icon: IconName; on: boolean; onClick?: () => void }[] = [
    { href: "/home", label: "Home", icon: "home", on: path === "/home" },
    { href: "/practice", label: "Practice", icon: "practice", on: PAGES[1].match(path) },
    { label: "Accents", icon: "globe", on: ["/australian", "/british", "/american", "/lesson"].some((x) => path.startsWith(x)), onClick: () => setSheet(true) },
    { href: "/progress", label: "Progress", icon: "progress", on: PAGES[2].match(path) },
    { href: "/me", label: "Me", icon: "user", on: ["/me", "/settings", "/words", "/subscription", "/notifications"].some((x) => path.startsWith(x)) },
  ];

  return (
    <div data-accent={accent} className="min-h-dvh">
      {/* Desktop and tablet header */}
      <header className="sticky top-0 z-40 border-b border-night/[0.06] bg-paper/85 backdrop-blur-md">
        <div className="shell-wide flex h-[64px] items-center gap-3 lg:h-[76px] lg:gap-5">
          <span className="lg:hidden">
            <Link href="/home" aria-label="CurryAF home" className="inline-flex">
              <LogoMark size={34} />
            </Link>
          </span>
          <span className="hidden lg:inline-flex">
            <Logo href="/home" />
          </span>

          {/* Mobile accent chip */}
          <button type="button" onClick={() => setSheet(true)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white py-1 pr-3 pl-1 ring-1 ring-night/10 lg:hidden" aria-label={`Accent: ${ACCENTS[accent].long}. Switch accent`}>
            <AccentBadge id={accent} size={32} />
            <span className={`voice leading-none ${accent === "us" ? "text-[19px]" : accent === "au" ? "text-[14px]" : "text-[17px]"}`}>{ACCENTS[accent].name}</span>
            <Icon name="chevronDown" size={16} className="text-mute" />
          </button>

          <nav aria-label="App" className="hidden items-center gap-1 lg:flex">
            <PageLink p={PAGES[0]} path={path} />
          </nav>
          <div className="hidden lg:block">
            <AccentBar current={accent} />
          </div>
          <nav aria-label="Sections" className="hidden items-center gap-1 lg:flex">
            <PageLink p={PAGES[1]} path={path} />
            <PageLink p={PAGES[2]} path={path} />
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <StreakButton />
            <div className="hidden 2xl:block">
              <Popover
                label="Aura"
                width={340}
                trigger={({ toggle, props }) => (
                  <button type="button" onClick={toggle} {...props} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-bold text-aura-deep tabular hover:bg-aura-tint">
                    <Icon name="aura" size={20} className="text-aura" />
                    {s.fresh ? 0 : LEARNER.aura.toLocaleString("en-GB")}
                  </button>
                )}
              >
                <div className="p-3">
                  <AuraLevel compact />
                  <p className="mt-3 text-sm text-mute">Earn Aura for every lesson, streak day and perfect score.</p>
                </div>
              </Popover>
            </div>
            <div className="hidden lg:block">
              <DailyButton />
            </div>
            <Bell />
            <div className="hidden lg:block">
              <AccountMenu />
            </div>
          </div>
        </div>
      </header>

      <main id="main" className="pb-[calc(96px+env(safe-area-inset-bottom))] lg:pb-20">
        {children}
      </main>

      {/* Mobile tab bar */}
      <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 border-t border-night/[0.06] bg-paper/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <ul className="mx-auto grid max-w-[560px] grid-cols-5">
          {tabs.map((t) => {
            const inner = (
              <>
                {t.on && <motion.span layoutId="tab-dot" className="absolute top-1.5 h-8 w-14 rounded-full bg-accent-tint" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                <motion.span className="relative" {...give}>
                  {t.label === "Accents" ? <AccentBadge id={accent} size={28} ring={t.on} /> : <Icon name={t.icon} size={24} filled={false} />}
                </motion.span>
                <span className={`relative text-[11px] font-semibold ${t.on ? "text-night" : "text-mute"}`}>{t.label}</span>
              </>
            );
            const cls = `relative flex min-h-[62px] w-full flex-col items-center justify-center gap-1 ${t.on ? "text-accent-deep" : "text-night/60"}`;
            return (
              <li key={t.label}>
                {t.href ? (
                  <Link href={t.href} aria-current={t.on ? "page" : undefined} className={cls}>
                    {inner}
                  </Link>
                ) : (
                  <button type="button" onClick={t.onClick} className={cls} aria-haspopup="dialog">
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <AccentSheet open={sheet} onClose={() => setSheet(false)} />
    </div>
  );
}

function PageLink({ p, path }: { p: (typeof PAGES)[number]; path: string }) {
  const on = p.match(path);
  return (
    <Link href={p.href} aria-current={on ? "page" : undefined} className={`relative inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-[15px] font-semibold transition-colors ${on ? "text-night" : "text-night/60 hover:text-night"}`}>
      <Icon name={p.icon} size={19} />
      <RollText text={p.label} />
      {on && <motion.span layoutId="page-underline" className="absolute inset-x-3.5 -bottom-[17px] h-[3px] rounded-full bg-accent" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
    </Link>
  );
}

export function AppPage({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`shell-wide pt-6 sm:pt-10 ${className}`}>{children}</div>;
}

export { ButtonLink };
