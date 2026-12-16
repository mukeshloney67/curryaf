"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Switch } from "@/design/ui";
import { resetProto, setPrefs, setProto, setSim, signInDemo, signOutDemo, useProto } from "@/prototype/store";
import { KineticText } from "@/design/kinetic";

type Screen = { href: string; label: string; note?: string; signedIn?: boolean };

const GROUPS: { title: string; sub: string; screens: Screen[] }[] = [
  {
    title: "Public site",
    sub: "What visitors see before signing up.",
    screens: [
      { href: "/", label: "Landing" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/accents", label: "The three accents", note: "With a sound table and a quiz" },
      { href: "/demo", label: "Try a lesson", note: "Interactive demo" },
      { href: "/about", label: "About and contact" },
      { href: "/pricing", label: "Pricing concept", note: "Example prices" },
      { href: "/faq", label: "FAQ", note: "Searchable" },
      { href: "/privacy", label: "Privacy policy", note: "Template" },
      { href: "/terms", label: "Terms", note: "Template" },
      { href: "/refunds", label: "Refunds", note: "Template" },
      { href: "/this-page-does-not-exist", label: "Not found (404)" },
    ],
  },
  {
    title: "Sign up and onboarding",
    sub: "Pretend accounts only. Nothing is created.",
    screens: [
      { href: "/join", label: "Sign up" },
      { href: "/login", label: "Log in", note: "Includes password reset" },
      { href: "/onboarding", label: "Onboarding", note: "Five steps", signedIn: true },
    ],
  },
  {
    title: "Learn",
    sub: "Home, the three accent worlds and lessons.",
    screens: [
      { href: "/home", label: "Home", signedIn: true },
      { href: "/british", label: "British English", signedIn: true },
      { href: "/american", label: "American English", signedIn: true },
      { href: "/australian", label: "Australian English", signedIn: true },
      { href: "/british/roadmap", label: "Learning roadmap", note: "Each accent has its own", signedIn: true },
      { href: "/lesson/uk-3-10", label: "Lesson details", signedIn: true },
      { href: "/play/uk-3-10", label: "Lesson player", note: "Play to the end for the completion screen", signedIn: true },
      { href: "/play/us-5-7", label: "Plus lesson (locked)", signedIn: true },
    ],
  },
  {
    title: "Practice",
    sub: "Simulated audio, recording and scoring throughout.",
    screens: [
      { href: "/practice", label: "Practice library", signedIn: true },
      { href: "/challenges", label: "Daily challenges", signedIn: true },
      { href: "/revision", label: "Personal revision", signedIn: true },
      { href: "/practice/speaking", label: "Speaking", signedIn: true },
      { href: "/practice/pronunciation", label: "Pronunciation", signedIn: true },
      { href: "/practice/listening", label: "Listening", signedIn: true },
      { href: "/practice/vocabulary", label: "Flashcards", signedIn: true },
      { href: "/practice/grammar", label: "Grammar", signedIn: true },
      { href: "/practice/slang", label: "Slang and expressions", signedIn: true },
      { href: "/practice/conversation", label: "Conversations", signedIn: true },
      { href: "/practice/conversation?s=coffee-london", label: "A conversation in progress", signedIn: true },
    ],
  },
  {
    title: "Progress",
    sub: "Charts, badges and the weekly league.",
    screens: [
      { href: "/progress", label: "Progress", signedIn: true },
      { href: "/achievements", label: "Achievements", signedIn: true },
      { href: "/leaderboard", label: "League", signedIn: true },
      { href: "/words", label: "Saved words", signedIn: true },
    ],
  },
  {
    title: "Account",
    sub: "Profile and preferences.",
    screens: [
      { href: "/me", label: "Profile", signedIn: true },
      { href: "/settings", label: "Settings", signedIn: true },
      { href: "/subscription", label: "Subscription", note: "Simulated trial and cancel", signedIn: true },
      { href: "/notifications", label: "Notifications", signedIn: true },
    ],
  },
  {
    title: "States",
    sub: "Loading, empty, error, success, locked, offline and celebrations.",
    screens: [{ href: "/states", label: "Screen states gallery", signedIn: true }],
  },
];

export function PrototypeHub() {
  const s = useProto();
  const router = useRouter();
  const who = !s.signedIn ? "Signed out" : s.fresh ? "First-time learner" : `Returning learner (${s.name})`;

  const persona = [
    {
      label: "Signed out",
      on: !s.signedIn,
      go: () => {
        signOutDemo();
        router.push("/");
      },
    },
    {
      label: "Returning learner",
      on: s.signedIn && !s.fresh,
      go: () => {
        signInDemo();
        router.push("/home");
      },
    },
    {
      label: "First-time learner",
      on: s.signedIn && s.fresh,
      go: () => {
        signInDemo({ fresh: true });
        router.push("/home");
      },
    },
  ];

  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-night/[0.06] bg-white">
        <div className="shell-wide flex min-h-16 items-center justify-between gap-4">
          <Logo />
          <span className="rounded-full border border-dashed border-night/30 px-3 py-1 text-[13px] font-semibold text-mute">Design prototype · Phase 1</span>
        </div>
      </header>
      <main id="main" className="shell-wide py-8 sm:py-12">
        <KineticText as="h1" trigger="mount" pace="title" text="Screen map" className="display text-[clamp(36px,8.5vw,80px)]" />
        <p className="mt-2 max-w-[62ch] text-[17px] text-night/75">
          Every screen in the redesign, in one place. All data is made up and stored only in this browser. Nothing here touches real accounts, payments or the existing backend.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex flex-col gap-5">
            {GROUPS.map((g) => (
              <section key={g.title} aria-labelledby={`g-${g.title}`} className="rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06] sm:p-6">
                <h2 id={`g-${g.title}`} className="text-xl font-semibold">
                  {g.title}
                </h2>
                <p className="mt-0.5 text-[15px] text-mute">{g.sub}</p>
                <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {g.screens.map((x) => (
                    <li key={x.href}>
                      <Link
                        href={x.href}
                        prefetch={x.href.startsWith("/this-page") ? false : undefined}
                        onClick={() => {
                          if (x.signedIn && !s.signedIn) signInDemo();
                        }}
                        className="group flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2 hover:bg-night/[0.04]"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{x.label}</span>
                          <span className="block truncate text-[13px] text-mute">{x.note ?? x.href}</span>
                        </span>
                        <Icon name="arrowRight" size={18} className="text-mute transition group-hover:translate-x-0.5" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <aside className="flex flex-col gap-5 lg:sticky lg:top-6 lg:self-start" aria-label="Prototype controls">
            <section aria-labelledby="who-h" className="rounded-[28px] bg-night p-5 text-white sm:p-6">
              <h2 id="who-h" className="text-lg font-semibold">
                View as
              </h2>
              <p className="mt-0.5 text-[14px] text-white/65">Now: {who}</p>
              <div className="mt-4 flex flex-col gap-2">
                {persona.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={p.go}
                    aria-pressed={p.on}
                    className={`flex min-h-12 items-center justify-between rounded-2xl px-4 text-left font-semibold ${p.on ? "bg-au text-night" : "bg-white/10 hover:bg-white/15"}`}
                  >
                    {p.label}
                    {p.on && <Icon name="check" size={18} stroke={3} />}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-[13px] text-white/60">Links to signed-in screens sign you in as the returning learner if you&apos;re signed out.</p>
            </section>

            <section aria-labelledby="sim-h" className="rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06] sm:p-6">
              <h2 id="sim-h" className="text-lg font-semibold">
                Simulate
              </h2>
              <div className="mt-1 divide-y divide-night/[0.06]">
                <Switch label="Offline" description="Shows the connection banner" checked={s.sim.offline} onChange={(v) => setSim({ offline: v })} />
                <Switch label="Empty data" description="Lists and charts with nothing in them" checked={s.sim.empty} onChange={(v) => setSim({ empty: v })} />
                <Switch label="Plus plan" description="Unlocks Plus lessons and scenarios" checked={s.plan === "plus"} onChange={(v) => setProto({ plan: v ? "plus" : "free" })} />
                <Switch label="Reduce motion" description="Same as the setting in the app" checked={s.prefs.reduceMotion} onChange={(v) => setPrefs({ reduceMotion: v })} />
              </div>
              <button
                type="button"
                onClick={() => resetProto()}
                className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-mist text-[14px] font-semibold hover:bg-night/[0.08]"
              >
                <Icon name="refresh" size={16} /> Reset everything
              </button>
            </section>

            <section className="rounded-[28px] bg-aura-tint p-5 text-aura-deep sm:p-6">
              <h2 className="text-lg font-semibold">What&apos;s simulated</h2>
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-[15px]">
                <li>Audio playback and recording: no sound or microphone is used.</li>
                <li>Pronunciation scores and conversation replies: scripted.</li>
                <li>Sign-in, sign-up and payments: pretend only.</li>
                <li>Learners, streaks, leagues and stats: example data.</li>
              </ul>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
