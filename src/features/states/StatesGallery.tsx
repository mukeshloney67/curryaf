"use client";

import Link from "next/link";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useRef, useState, type ReactNode } from "react";
import { LogoMark, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { toast } from "@/design/overlay";
import { Button, ButtonLink, Chip, Field, Skeleton, Tag } from "@/design/ui";
import { BADGES, lessonById } from "@/mock/learning";
import { setSim, signInDemo, useProto } from "@/prototype/store";
import { useRouter } from "next/navigation";
import { Complete } from "../lesson/Player";
import { BadgeCelebration } from "../progress/Achievements";
import { KineticText, Reveal, RollingWord, RollText, type RollWord } from "@/design/kinetic";

const TOC = [
  ["loading", "Loading"],
  ["empty", "Empty"],
  ["error", "Error"],
  ["success", "Success"],
  ["locked", "Locked"],
  ["offline", "Offline"],
  ["complete", "Lesson complete"],
  ["badge", "Achievement"],
  ["notify", "Notifications"],
  ["motion", "Motion"],
  ["first", "First-time and returning"],
] as const;

function Specimen({ id, title, sub, children, actions }: { id: string; title: string; sub: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 rounded-[32px] bg-white p-5 ring-1 ring-night/[0.06] sm:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id={`${id}-h`} className="text-xl font-semibold">
            {title}
          </h2>
          <p className="mt-1 max-w-[60ch] text-mute">{sub}</p>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Frame({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <figure className={`m-0 flex flex-col gap-2 ${className}`}>
      <div className="flex-1 rounded-[24px] bg-paper p-5">{children}</div>
      <figcaption className="px-1 text-[13px] font-semibold text-mute">{label}</figcaption>
    </figure>
  );
}

/* ── Error with a working retry ────────────────────────────────────────── */

function RetryDemo() {
  const [state, setState] = useState<"error" | "loading" | "ok">("error");
  return (
    <AnimatePresence mode="wait" initial={false}>
      {state === "error" && (
        <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3 py-4 text-center">
          <Mascot size={80} mood="sad" />
          <p className="text-lg font-semibold">This lesson didn&apos;t load</p>
          <p className="max-w-[36ch] text-[15px] text-mute">Check your connection and try again. Your progress so far is saved.</p>
          <Button
            variant="primary"
            icon="refresh"
            onClick={() => {
              setState("loading");
              window.setTimeout(() => setState("ok"), 1400);
            }}
          >
            Try again
          </Button>
        </motion.div>
      )}
      {state === "loading" && (
        <motion.div key="l" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3 py-10" role="status">
          <LogoMark size={48} typing />
          <p className="text-[15px] text-mute">Loading lesson…</p>
        </motion.div>
      )}
      {state === "ok" && (
        <motion.div key="o" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="inline-flex size-16 items-center justify-center rounded-full bg-good text-white">
            <Icon name="check" size={30} stroke={3} />
          </span>
          <p className="text-lg font-semibold">Back on track</p>
          <button type="button" onClick={() => setState("error")} className="text-[14px] font-semibold text-mute underline underline-offset-2">
            Show the error again
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const DEMO_WORDS: RollWord[] = [
  { text: "local", className: "voice text-night" },
  { text: "Londoner", accent: "uk", className: "voice text-uk" },
  { text: "New Yorker", accent: "us", className: "voice text-us uppercase" },
  { text: "Sydneysider", accent: "au", className: "voice text-au-deep" },
];

/** The motion borrowed from the portfolio, each with a way to play it again. */
function MotionSpecimen() {
  const [run, setRun] = useState(0);
  const [chip, setChip] = useState("Speak");
  return (
    <Specimen
      id="motion"
      title="Motion"
      sub="Borrowed from Mukesh's portfolio: letters that rise and settle, links that roll, a word that keeps changing in brackets, and a springy press. Everything here goes still with reduce motion."
      actions={
        <Button variant="soft" size="sm" icon="replay" onClick={() => setRun((r) => r + 1)}>
          Replay
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Frame label="Headline letters, on scroll or on load">
          <KineticText key={run} as="p" trigger="mount" text="Sound like you belong." className="display text-[clamp(32px,4vw,52px)]" />
        </Frame>
        <Frame label="Rolling word in brackets">
          <p className="display text-[clamp(28px,3.4vw,44px)]">
            Sound like a <RollingWord words={DEMO_WORDS} hold={1800} label="local" />
          </p>
        </Frame>
        <Frame label="Hover or tab to a link: the letters roll">
          <div className="flex flex-wrap items-center gap-3">
            <a href="#motion" className="inline-flex min-h-11 items-center rounded-full px-4 text-[16px] font-semibold ring-1 ring-night/15">
              <RollText text="How it works" />
            </a>
            <Button variant="primary" iconRight="arrowRight">
              Start learning free
            </Button>
          </div>
        </Frame>
        <Frame label="Press a chip: it gives a little">
          <div className="flex flex-wrap gap-2">
            {["Speak", "Listen", "Words"].map((c) => (
              <Chip key={c} on={chip === c} onClick={() => setChip(c)}>
                {c}
              </Chip>
            ))}
          </div>
        </Frame>
        <Frame label="Blocks slide up from behind their edge" className="md:col-span-2">
          <Reveal key={run}>
            <p className="max-w-[60ch] text-[17px] text-night/80">Used sparingly: once per section at most, so the page doesn&apos;t feel like everything is arriving at once.</p>
          </Reveal>
        </Frame>
      </div>
    </Specimen>
  );
}

export function StatesGallery() {
  const s = useProto();
  const router = useRouter();
  const [badge, setBadge] = useState(false);
  const [run, setRun] = useState(0);
  const found = lessonById("uk-3-10");
  // Mount the completion screen only once it scrolls into view, so its confetti plays where you can see it.
  const completeRef = useRef<HTMLDivElement>(null);
  const completeSeen = useInView(completeRef, { once: true, amount: 0.4 });
  const streakBadge = BADGES.find((b) => b.id === "streak-30")!;

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <p className="text-[15px] font-semibold text-aura-deep">Prototype review</p>
      <KineticText as="h1" trigger="mount" pace="title" text="Screen states" className="display text-[clamp(36px,8.5vw,80px)]" />
      <p className="mt-2 max-w-[60ch] text-[17px] text-night/75">Every state a screen can be in, gathered on one page. Buttons here trigger the real components used across the app.</p>

      <nav aria-label="States on this page" className="sticky top-[76px] z-[5] -mx-2 mt-6 overflow-x-auto bg-paper/90 px-2 py-3 backdrop-blur">
        <ul className="flex gap-2">
          {TOC.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="inline-flex min-h-10 items-center rounded-full bg-white px-4 text-[14px] font-semibold whitespace-nowrap ring-1 ring-night/10 hover:ring-night/30">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-4 flex flex-col gap-5">
        <Specimen id="loading" title="Loading" sub="Skeletons keep the layout still while content arrives. Short waits show the typing logo instead.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Frame label="Lesson card">
              <Skeleton className="h-36 w-full rounded-[22px]" />
              <Skeleton className="mt-4 h-5 w-2/3" />
              <Skeleton className="mt-2 h-4 w-1/2" />
            </Frame>
            <Frame label="List">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 py-2">
                  <Skeleton className="size-11 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="mt-2 h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </Frame>
            <Frame label="Short wait">
              <div className="flex h-full flex-col items-center justify-center gap-3 py-6" role="status">
                <LogoMark size={52} typing />
                <p className="text-[15px] text-mute">Checking your answer…</p>
              </div>
            </Frame>
          </div>
        </Specimen>

        <Specimen
          id="empty"
          title="Empty"
          sub="Each empty screen says what will appear there and gives one way to start."
          actions={
            <Button variant="soft" size="sm" onClick={() => setSim({ empty: !s.sim.empty })}>
              {s.sim.empty ? "Turn off empty data" : "Show empty data everywhere"}
            </Button>
          }
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Frame label="Saved words">
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <Mascot size={76} mood="wow" />
                <p className="text-lg font-semibold">No saved words yet</p>
                <p className="max-w-[34ch] text-[15px] text-mute">Tap the bookmark on any word to keep it here.</p>
                <ButtonLink href="/practice/vocabulary" variant="primary" size="sm" icon="cards">
                  Open flashcards
                </ButtonLink>
              </div>
            </Frame>
            <Frame label="Search with no results">
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <Icon name="search" size={36} className="text-faint" />
                <p className="text-lg font-semibold">Nothing matches &ldquo;bloke&rdquo;</p>
                <p className="max-w-[34ch] text-[15px] text-mute">Try another spelling, or look in all three accents.</p>
                <Button variant="soft" size="sm">
                  Clear filters
                </Button>
              </div>
            </Frame>
          </div>
        </Specimen>

        <Specimen id="error" title="Error" sub="Errors say what happened and what to do next. The retry below works.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Frame label="Page failed to load, with retry">
              <RetryDemo />
            </Frame>
            <Frame label="Microphone blocked">
              <div className="flex flex-col gap-3 py-2">
                <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-bad-tint text-bad">
                  <Icon name="mic" size={24} />
                </span>
                <p className="text-lg font-semibold">CurryAF can&apos;t hear you</p>
                <ol className="list-decimal pl-5 text-[15px] text-night/80">
                  <li>Tap the lock icon in your address bar.</li>
                  <li>Set Microphone to Allow.</li>
                  <li>Come back and tap record.</li>
                </ol>
                <Button variant="soft" size="sm" className="self-start">
                  Type my answer instead
                </Button>
              </div>
            </Frame>
            <Frame label="Form field">
              <Field label="Email" defaultValue="maya@" error="That email is missing the part after @." />
            </Frame>
          </div>
        </Specimen>

        <Specimen
          id="success"
          title="Success"
          sub="Small wins get a toast; bigger ones get a full moment (see lesson complete)."
          actions={
            <>
              <Button variant="soft" size="sm" icon="bookmark" onClick={() => toast("Saved to your words", { icon: "bookmark" })}>
                Saved toast
              </Button>
              <Button variant="soft" size="sm" icon="check" onClick={() => toast("Profile saved", { icon: "check", tone: "good" })}>
                Done toast
              </Button>
            </>
          }
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Frame label="Correct answer">
              <div className="rounded-[20px] bg-good-tint p-4 text-good">
                <p className="voice text-[26px] leading-tight">Spot on!</p>
                <p className="text-[15px] text-good/90">&lsquo;Take away&rsquo; means they&apos;re taking it with them.</p>
              </div>
            </Frame>
            <Frame label="Settings saved">
              <div className="flex items-center gap-3 rounded-full bg-night py-2.5 pr-5 pl-3 text-white shadow-float">
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-good">
                  <Icon name="check" size={16} stroke={3} />
                </span>
                <span className="text-[15px] font-semibold">Daily goal saved</span>
              </div>
            </Frame>
          </div>
        </Specimen>

        <Specimen id="locked" title="Locked" sub="Locked content explains why and how to open it, never just a padlock.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Frame label="Locked by progress">
              <div className="flex items-center gap-4">
                <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-mist text-mute">
                  <Icon name="lock" size={26} />
                </span>
                <div>
                  <p className="font-semibold">Unit 6 · Talking about plans</p>
                  <p className="text-[15px] text-mute">Finish unit 5 to open it. 3 lessons to go.</p>
                </div>
              </div>
            </Frame>
            <Frame label="Plus content">
              <div className="flex items-center gap-4">
                <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-au text-night">
                  <Icon name="crown" size={26} />
                </span>
                <div className="flex-1">
                  <p className="font-semibold">Job interview in New York</p>
                  <p className="text-[15px] text-mute">A Plus conversation. Free for 7 days.</p>
                </div>
                <ButtonLink href="/subscription" variant="primary" size="sm">
                  See Plus
                </ButtonLink>
              </div>
            </Frame>
          </div>
        </Specimen>

        <Specimen
          id="offline"
          title="Offline"
          sub="A banner at the top while the connection is down. Downloaded lessons keep working."
          actions={
            <Button variant={s.sim.offline ? "primary" : "soft"} size="sm" icon="wifiOff" onClick={() => setSim({ offline: !s.sim.offline })}>
              {s.sim.offline ? "Go back online" : "Simulate offline"}
            </Button>
          }
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Frame label="Banner">
              <div className="flex items-center gap-3 rounded-full bg-night py-2.5 pr-2.5 pl-4 text-sm text-white">
                <Icon name="wifiOff" size={18} className="text-au" />
                <span className="flex-1">
                  <strong>You&apos;re offline.</strong> Downloaded lessons still work.
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-semibold">Retry</span>
              </div>
            </Frame>
            <Frame label="Needs a connection">
              <div className="flex items-center gap-4">
                <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-mist text-mute">
                  <Icon name="wifiOff" size={24} />
                </span>
                <div>
                  <p className="font-semibold">Conversations need the internet</p>
                  <p className="text-[15px] text-mute">Try flashcards or a downloaded lesson while you wait.</p>
                </div>
              </div>
            </Frame>
          </div>
        </Specimen>

        <Specimen
          id="complete"
          title="Lesson complete"
          sub="The end of every lesson: aura counts up, the streak flame pulses and confetti falls (unless motion is reduced)."
          actions={
            <Button variant="soft" size="sm" icon="replay" onClick={() => setRun((r) => r + 1)}>
              Replay
            </Button>
          }
        >
          <div ref={completeRef} className="min-h-[600px] rounded-[24px] bg-paper px-4 py-8" data-accent="uk">
            {found && completeSeen && <Complete key={run} lesson={found.lesson} unit={found.unit} correct={5} total={6} secs={260} as="h3" />}
          </div>
        </Specimen>

        <Specimen
          id="badge"
          title="Achievement unlocked"
          sub="A badge gets its own moment, with a share card."
          actions={
            <Button variant="primary" size="sm" icon="star" onClick={() => setBadge(true)}>
              Unlock a badge
            </Button>
          }
        >
          <Frame label="Badge row on the achievements page">
            <div className="flex items-center gap-3">
              <Tag tone="aura" icon="sparkle">
                New
              </Tag>
              <span className="font-semibold">{streakBadge.name}</span>
              <span className="text-mute">{streakBadge.how}</span>
            </div>
          </Frame>
        </Specimen>

        <Specimen
          id="notify"
          title="Notifications"
          sub="Toasts for things that just happened; the bell for things you might have missed."
          actions={
            <>
              <Button variant="soft" size="sm" icon="flame" onClick={() => toast("Six minutes keeps day 24 alive", { icon: "flame" })}>
                Streak nudge
              </Button>
              <Button variant="soft" size="sm" icon="info" onClick={() => toast("Prototype only: nothing was sent", { icon: "info" })}>
                Info toast
              </Button>
            </>
          }
        >
          <Frame label="Full list">
            <Link href="/notifications" className="inline-flex min-h-10 items-center gap-1 font-semibold underline decoration-2 underline-offset-4">
              Open the notifications page
            </Link>
          </Frame>
        </Specimen>

        <MotionSpecimen />

        <Specimen id="first" title="First-time and returning" sub="Home, progress, saved words and the league all have a first-time version. Switch between them here.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className={`flex flex-col gap-3 rounded-[24px] p-5 ${s.fresh ? "bg-aura-tint ring-2 ring-aura" : "bg-paper"}`}>
              <p className="text-lg font-semibold">First-time learner</p>
              <p className="text-[15px] text-mute">No history: a getting-started checklist, empty charts with guidance, an empty phrasebook.</p>
              <Button
                variant={s.fresh ? "primary" : "soft"}
                className="self-start"
                onClick={() => {
                  signInDemo({ fresh: true });
                  router.push("/home");
                }}
              >
                View as first-time
              </Button>
            </div>
            <div className={`flex flex-col gap-3 rounded-[24px] p-5 ${!s.fresh ? "bg-aura-tint ring-2 ring-aura" : "bg-paper"}`}>
              <p className="text-lg font-semibold">Returning learner</p>
              <p className="text-[15px] text-mute">Maya, 23-day streak: continue card, stats, league position and revision queue.</p>
              <Button
                variant={!s.fresh ? "primary" : "soft"}
                className="self-start"
                onClick={() => {
                  signInDemo();
                  router.push("/home");
                }}
              >
                View as returning
              </Button>
            </div>
          </div>
        </Specimen>
      </div>

      <BadgeCelebration badge={{ ...streakBadge, got: "Today" }} open={badge} onClose={() => setBadge(false)} />
    </div>
  );
}
