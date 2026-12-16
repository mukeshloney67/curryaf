"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge, Logo, LogoMark } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Sheet } from "@/design/overlay";
import { Popover } from "@/design/popover";
import { ButtonLink, ProgressBar, ProgressRing, Skeleton } from "@/design/ui";
import { give, RollText } from "@/design/kinetic";
import { api, refresh, useApi } from "@/lib/api";
import { AppData, signOut, useContentData, useLearner, useMe } from "@/lib/session";
import type { NotificationItem } from "@/lib/types";
import { AuraLevel, WeekDots } from "../progress/widgets";
import { useAppAccent } from "./accent";

const PAGES: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/home", label: "Home", icon: "home", match: (p) => p === "/home" },
  { href: "/practice", label: "Practice", icon: "practice", match: (p) => p.startsWith("/practice") || p.startsWith("/challenges") || p.startsWith("/revision") },
  { href: "/progress", label: "Progress", icon: "progress", match: (p) => ["/progress", "/achievements", "/leaderboard"].some((x) => p.startsWith(x)) },
];

/** How far along each accent's path the learner is, 0–1. */
export function useTrackPct() {
  const { glance } = useLearner();
  return (id: AccentId) => glance.tracks[id] ?? 0;
}

/* ── Accent switcher (desktop) ─────────────────────────────────────────── */

function AccentBar({ current }: { current: AccentId }) {
  const router = useRouter();
  const pctOf = useTrackPct();
  return (
    <nav aria-label="Accents" className="flex items-center rounded-full bg-white p-1 ring-1 ring-inset ring-night/10">
      {ACCENT_ORDER.map((id) => {
        const on = id === current;
        const A = ACCENTS[id];
        const pct = pctOf(id);
        return (
          <Link
            key={id}
            href={A.href}
            data-accent={id}
            aria-current={on ? "page" : undefined}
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
  const { glance, learner } = useLearner();
  const n = glance.streak;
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
        <p className="mt-1 text-sm text-mute">
          {n ? (glance.doneToday ? `Today's done. Best so far: ${glance.best} days.` : "Practise today to keep it going.") : "Finish one lesson or practice to light the flame."}
        </p>
        <div className="mt-4">
          <WeekDots week={glance.week} today={glance.weekday} goal={learner.dailyMinutes} />
        </div>
      </div>
    </Popover>
  );
}

function DailyButton() {
  const { glance, learner } = useLearner();
  const done = glance.todayMinutes;
  const goal = learner.dailyMinutes;
  return (
    <Link href="/challenges" className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-night py-1 pr-4 pl-1 text-[15px] font-semibold whitespace-nowrap text-white shadow-[0_3px_0_0_var(--primary-ledge)] transition active:translate-y-0.5 active:shadow-[0_1px_0_0_var(--primary-ledge)]">
      <ProgressRing value={Math.min(1, done / goal)} size={36} stroke={3.5} color="#FFBE0B" track="rgb(255 255 255 / .2)" label={`${done} of ${goal} minutes today`}>
        <Icon name="play" size={13} />
      </ProgressRing>
      <span className="2xl:hidden">Daily</span>
      <span className="hidden 2xl:inline">Daily practice</span>
    </Link>
  );
}

/** "20m", "3h", "Tue", "12 Oct": how long ago, briefly. */
export function ago(iso: string) {
  const ms = Date.now() - Date.parse(iso);
  if (ms < 60_000) return "now";
  if (ms < 3600_000) return `${Math.floor(ms / 60_000)}m`;
  if (ms < 86400_000) return `${Math.floor(ms / 3600_000)}h`;
  if (ms < 6 * 86400_000) return new Date(iso).toLocaleDateString("en-GB", { weekday: "short" });
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function Bell() {
  const { me } = useLearner();
  const [open, setOpen] = useState(false);
  const { data } = useApi<{ notifications: NotificationItem[] }>(open ? "/api/notifications" : null);
  const unread = me.unread;
  const list = (data?.notifications ?? []).slice(0, 5);
  const markRead = async () => {
    await api("/api/notifications", { method: "POST" }).catch(() => undefined);
    refresh("/api/me");
    refresh("/api/notifications");
  };
  return (
    <Popover
      label="Notifications"
      width={380}
      trigger={({ toggle, props }) => (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            toggle();
          }}
          {...props}
          aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
          className="relative inline-flex size-11 items-center justify-center rounded-full hover:bg-night/[0.06]"
        >
          <Icon name="bell" size={22} />
          {unread > 0 && <span className="absolute top-2 right-2.5 size-2.5 rounded-full bg-bad ring-2 ring-paper" />}
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between px-3 pt-2 pb-1">
            <p className="font-semibold">Notifications</p>
            {unread > 0 && (
              <button type="button" className="min-h-9 rounded-full px-3 text-sm font-semibold text-aura-deep hover:bg-aura-tint" onClick={markRead}>
                Mark all read
              </button>
            )}
          </div>
          {!data ? (
            <div className="flex flex-col gap-2 p-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : list.length ? (
            <NotificationList list={list} onPick={close} />
          ) : (
            <p className="px-3 py-6 text-center text-sm text-mute">Nothing yet. Reminders and wins will show up here.</p>
          )}
          <Link href="/notifications" onClick={close} className="mt-1 flex min-h-11 items-center justify-center rounded-2xl text-sm font-semibold hover:bg-night/[0.05]">
            See all
          </Link>
        </div>
      )}
    </Popover>
  );
}

const NTONE: Record<string, string> = { flame: "bg-flame-tint text-flame", aura: "bg-aura-tint text-aura", au: "bg-au-tint text-au-deep", uk: "bg-uk-tint text-uk", us: "bg-us-tint text-us", good: "bg-good-tint text-good" };

export function NotificationList({ list, onPick }: { list: NotificationItem[]; onPick?: () => void }) {
  return (
    <ul className="flex flex-col">
      {list.map((n) => {
        const body = (
          <>
            <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full ${NTONE[n.tone] ?? NTONE.aura}`}>
              <Icon name={n.icon as IconName} size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] leading-snug font-semibold">{n.title}</span>
              {n.body && <span className="block text-sm text-mute">{n.body}</span>}
            </span>
            <span className="flex flex-col items-end gap-1.5">
              <span className="text-xs text-faint">{ago(n.at)}</span>
              {!n.read && <span className="size-2 rounded-full bg-aura" aria-label="Unread" />}
            </span>
          </>
        );
        return (
          <li key={n.id}>
            {n.href ? (
              <Link href={n.href} onClick={onPick} className="flex gap-3 rounded-2xl p-3 hover:bg-night/[0.03]">
                {body}
              </Link>
            ) : (
              <div className="flex gap-3 rounded-2xl p-3">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Avatar({ size = 40 }: { size?: number }) {
  const { learner, user, isPlus } = useLearner();
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.42, background: learner.avatar }} aria-hidden="true">
      {(user.name || learner.handle)[0]?.toUpperCase()}
      {isPlus && (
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
  const { user, learner, isPlus, me } = useLearner();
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
              <p className="truncate font-semibold">{user.name || `@${learner.handle}`}</p>
              <p className="text-sm text-mute">{isPlus ? "CurryAF Plus" : "Free plan"}</p>
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          {MENU.map((m) => (
            <Link key={m.href} href={m.href} role="menuitem" onClick={close} className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium hover:bg-night/[0.05] focus-visible:bg-night/[0.05]">
              <Icon name={m.icon} size={19} className="text-mute" /> {m.label}
            </Link>
          ))}
          {me.isAdmin && (
            <Link href="/admin" role="menuitem" onClick={close} className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium hover:bg-night/[0.05] focus-visible:bg-night/[0.05]">
              <Icon name="layers" size={19} className="text-mute" /> Admin
            </Link>
          )}
          <div className="my-1 h-px bg-line" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              signOut();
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
  const router = useRouter();
  const pctOf = useTrackPct();
  return (
    <Sheet open={open} onClose={onClose} title="Switch accent" description="Each accent keeps its own path. Your streak and Aura carry across.">
      <ul className="flex flex-col gap-3">
        {ACCENT_ORDER.map((id) => {
          const A = ACCENTS[id];
          const on = id === current;
          const pct = pctOf(id);
          return (
            <li key={id} data-accent={id}>
              <button
                type="button"
                onClick={() => {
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

export function ShellSkeleton() {
  return (
    <div className="min-h-dvh" aria-busy="true" aria-label="Loading">
      <div className="flex h-[72px] items-center gap-4 border-b border-line px-6">
        <LogoMark size={32} typing />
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

/** Couldn't reach the server: say so, and offer a retry. */
function GateError({ retry }: { retry: () => void }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <LogoMark size={48} />
      <h1 className="display-tight text-[clamp(28px,4vw,40px)]">We couldn&apos;t load CurryAF</h1>
      <p className="max-w-[40ch] text-night/75">Check your connection and try again. Your progress is saved.</p>
      <button type="button" onClick={retry} className="min-h-12 rounded-full bg-night px-6 font-semibold text-white">
        Try again
      </button>
    </main>
  );
}

/**
 * Everything inside the app needs a signed-in learner and the content library. This loads both,
 * shows a skeleton meanwhile, and sends people who aren't signed in (or haven't finished
 * onboarding) to the right place.
 */
export function AppGate({ children, onboarding = false }: { children: ReactNode; onboarding?: boolean }) {
  const { me, signedIn, learner, error, mutate } = useMe();
  const content = useContentData();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (!me) return;
    if (!me.signedIn) router.replace(`/login?next=${encodeURIComponent(path)}`);
    else if (!learner && !onboarding) router.replace("/onboarding");
  }, [me, learner, onboarding, path, router]);
  if (error && !me) return <GateError retry={() => mutate()} />;
  if (!me || !signedIn) return <ShellSkeleton />;
  if (onboarding && !learner) return <>{children}</>;
  if (!learner || !content) return <ShellSkeleton />;
  return <AppData value={{ me: signedIn, learner, content }}>{children}</AppData>;
}

/* ── Shell ─────────────────────────────────────────────────────────────── */

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AppGate>
      <Shell>{children}</Shell>
    </AppGate>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const accent = useAppAccent();
  const { glance } = useLearner();
  const [sheet, setSheet] = useState(false);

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
        <div className="shell-wide flex h-[64px] items-center gap-3 lg:h-[76px] lg:gap-3 2xl:gap-5">
          <span className="2xl:hidden">
            <Link href="/home" aria-label="CurryAF home" className="inline-flex">
              <LogoMark size={34} />
            </Link>
          </span>
          <span className="hidden 2xl:inline-flex">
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
                    {glance.level.aura.toLocaleString("en-GB")}
                  </button>
                )}
              >
                <div className="p-3">
                  <AuraLevel compact aura={glance.level.aura} />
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
      <span className="hidden xl:inline">
        <RollText text={p.label} />
      </span>
      <span className="sr-only xl:hidden">{p.label}</span>
      {on && <motion.span layoutId="page-underline" className="absolute inset-x-3.5 -bottom-[17px] h-[3px] rounded-full bg-accent" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
    </Link>
  );
}

export function AppPage({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`shell-wide pt-6 sm:pt-10 ${className}`}>{children}</div>;
}

export { ButtonLink };
