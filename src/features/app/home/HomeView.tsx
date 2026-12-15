"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Scene } from "@/design/scenes";
import { ButtonLink, DemoTag, ProgressBar, ProgressRing, Tag } from "@/design/ui";
import { DAILY } from "@/mock/content";
import { KIND, LEARNER, TRACKS, currentLesson } from "@/mock/learning";
import { setProto, useProto } from "@/prototype/store";
import { AuraLevel, LeagueMini, WeekDots } from "../../progress/widgets";
import { GREETINGS, useAppAccent } from "../accent";
import { trackPct } from "../AppShell";

function Greeting({ accent, fresh, name }: { accent: AccentId; fresh: boolean; name: string }) {
  const g = GREETINGS[accent](name);
  const reduce = useReducedMotion();
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <motion.h1
          key={accent}
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className={`voice leading-[0.95] ${accent === "us" ? "text-[clamp(52px,7vw,92px)]" : accent === "au" ? "text-[clamp(38px,5.2vw,68px)]" : "text-[clamp(46px,6.2vw,84px)]"} ${accent === "au" ? "text-au-deep" : "text-accent"}`}
        >
          {fresh ? `Welcome, ${name}!` : g.hi}
        </motion.h1>
        <p className="mt-3 max-w-[44ch] text-[18px] text-night/75">{fresh ? "Your path is ready. Let's do your first lesson: it takes about five minutes." : g.nudge}</p>
      </div>
      <div className="hidden shrink-0 sm:block">
        <Mascot accent={accent} mood={fresh ? "wow" : "grin"} size={128} bob />
      </div>
    </div>
  );
}

function ContinueCard({ accent, fresh }: { accent: AccentId; fresh: boolean }) {
  const cur = currentLesson(accent, fresh);
  if (!cur) return null;
  const { lesson, unit } = cur;
  const K = KIND[lesson.kind];
  return (
    <section aria-labelledby="continue" data-accent={accent} className="relative isolate overflow-hidden rounded-[36px] bg-accent text-on-accent">
      <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 hidden w-[52%] overflow-hidden md:block">
        <div className="absolute inset-0 [mask-image:linear-gradient(to_right,transparent,black_40%)]">
          <Scene id={accent} />
        </div>
      </div>
      <div className="flex flex-col gap-5 p-6 sm:p-9 md:max-w-[58%]">
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone="white">
            Unit {unit.n} · {unit.title}
          </Tag>
          <Tag tone="white" icon={K.icon}>
            {K.label}
          </Tag>
        </div>
        <div>
          <p className="text-[15px] font-semibold opacity-80">{fresh ? "Your first lesson" : "Continue where you left off"}</p>
          <h2 id="continue" className="display-tight mt-1 text-[clamp(30px,3.6vw,46px)]">
            {lesson.title}
          </h2>
        </div>
        <div className="flex items-center gap-3 text-sm font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="clock" size={16} /> {lesson.minutes} min
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="aura" size={16} /> +{lesson.aura} Aura
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <ButtonLink href={`/play/${lesson.id}`} size="lg" variant="light" icon="play" className="ring-0">
            {fresh ? "Start lesson" : "Continue"}
          </ButtonLink>
          <Link href={`/lesson/${lesson.id}`} className="text-[15px] font-semibold underline decoration-2 underline-offset-4">
            Lesson details
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <ProgressBar value={unit.done / unit.lessons.length} color={accent === "au" ? "bg-night" : "bg-white"} track={accent === "au" ? "bg-night/15" : "bg-white/25"} height={8} label={`Unit ${unit.n} progress`} />
          <span className="shrink-0 text-sm font-semibold tabular">
            {unit.done}/{unit.lessons.length}
          </span>
        </div>
      </div>
    </section>
  );
}

function TodayCard({ fresh }: { fresh: boolean }) {
  const s = useProto();
  const done = fresh ? 0 : LEARNER.todayMinutes;
  return (
    <section aria-labelledby="today" className="flex flex-col gap-5 rounded-[36px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="today" className="text-lg font-semibold">
            Today
          </h2>
          <p className="text-sm text-mute">
            {done} of {s.minutes} minutes
          </p>
        </div>
        {!fresh && <DemoTag />}
      </div>
      <div className="flex items-center gap-5">
        <ProgressRing value={done / s.minutes} size={96} stroke={11} color="var(--color-flame)" label={`${done} of ${s.minutes} minutes done today`}>
          <span className="display-tight text-2xl tabular">{done}</span>
        </ProgressRing>
        <div>
          <p className="flex items-center gap-1.5 text-[17px] font-semibold">
            <Icon name="flame" size={20} className={fresh ? "text-faint" : "text-flame"} />
            {fresh ? "No streak yet" : `${LEARNER.streak}-day streak`}
          </p>
          <p className="mt-1 text-sm text-mute">{fresh ? "Finish one lesson to start it." : `${s.minutes - done} more minutes keeps it going.`}</p>
        </div>
      </div>
      <WeekDots week={fresh ? [0, 0, 0, 0, 0, 0, 0] : LEARNER.week} goal={s.minutes} />
      <ButtonLink href="/challenges" variant="soft" block icon="play" className="mt-auto">
        {fresh ? "Try a 2-minute challenge" : "Quick 2-minute practice"}
      </ButtonLink>
    </section>
  );
}

function Tracks({ fresh, current }: { fresh: boolean; current: AccentId }) {
  return (
    <section aria-labelledby="tracks">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 id="tracks" className="display-tight text-[28px]">
          Your accents
        </h2>
        {!fresh && <DemoTag />}
      </div>
      <ul className="no-scrollbar -mx-[clamp(16px,4vw,48px)] flex snap-x gap-4 overflow-x-auto px-[clamp(16px,4vw,48px)] pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {ACCENT_ORDER.map((id) => {
          const A = ACCENTS[id];
          const pct = trackPct(id, fresh);
          const next = currentLesson(id, fresh);
          const on = id === current;
          return (
            <li key={id} data-accent={id} className="w-[80%] shrink-0 snap-start md:w-auto">
              <Link
                href={A.href}
                onClick={() => setProto({ accent: id })}
                className={`group flex h-full flex-col gap-4 rounded-[28px] p-5 transition hover:-translate-y-1 ${on ? "bg-accent-tint ring-2 ring-accent" : "bg-white ring-1 ring-night/[0.06] hover:ring-night/15"}`}
              >
                <div className="flex items-center justify-between">
                  <AccentBadge id={id} size={44} />
                  <ProgressRing value={pct} size={64} stroke={7} color={A.ink} label={`${Math.round(pct * 100)}% of ${A.long}`}>
                    <span className="text-[15px] font-bold tabular">{Math.round(pct * 100)}%</span>
                  </ProgressRing>
                </div>
                <div>
                  <p className={`voice leading-tight ${id === "us" ? "text-[30px]" : id === "au" ? "text-[22px]" : "text-[27px]"}`}>{A.long}</p>
                  <p className="mt-1 text-sm text-mute">{fresh ? "Not started" : `${TRACKS[id].done} of ${TRACKS[id].total} lessons`}</p>
                </div>
                {next && (
                  <p className="mt-auto flex items-center gap-2 border-t border-night/[0.07] pt-3 text-sm">
                    <Icon name={KIND[next.lesson.kind].icon} size={16} className="text-accent-deep" />
                    <span className="min-w-0 flex-1 truncate font-medium">Next: {next.lesson.title}</span>
                    <Icon name="arrowRight" size={16} className="text-mute transition group-hover:translate-x-0.5" />
                  </p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const ACTS: { href: string; icon: IconName; label: string; title: string; detail: string; mins: number; tone: string }[] = [
  { href: "/practice/vocabulary", icon: "cards", label: "Word of the day", title: DAILY.word.word, detail: DAILY.word.meaning, mins: 1, tone: "bg-uk-tint text-uk" },
  { href: "/practice/slang", icon: "quote", label: "Slang of the day", title: DAILY.slang.text, detail: DAILY.slang.meaning, mins: 2, tone: "bg-au-tint text-au-deep" },
  { href: "/practice/listening", icon: "headphones", label: "Listening challenge", title: DAILY.listening.title, detail: DAILY.listening.setting, mins: 3, tone: "bg-us-tint text-us" },
  { href: "/practice/speaking", icon: "mic", label: "Speaking challenge", title: "Your perfect weekend", detail: `${DAILY.speaking.seconds} seconds, out loud`, mins: 2, tone: "bg-flame-tint text-flame" },
  { href: "/practice/pronunciation", icon: "wave", label: "Pronunciation drill", title: DAILY.pronunciation.word, detail: DAILY.pronunciation.focus, mins: 2, tone: "bg-aura-tint text-aura" },
  { href: "/practice/conversation", icon: "chat", label: "Conversation", title: DAILY.conversation.title, detail: `${DAILY.conversation.partner.name}, ${DAILY.conversation.partner.role}`, mins: DAILY.conversation.minutes, tone: "bg-good-tint text-good" },
];

function DailyActivities({ fresh }: { fresh: boolean }) {
  return (
    <section aria-labelledby="daily">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="daily" className="display-tight text-[28px]">
            Today&apos;s practice
          </h2>
          <p className="text-sm text-mute">Short and sweet. New ones every day.</p>
        </div>
        <Link href="/challenges" className="inline-flex min-h-10 items-center gap-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">
          Daily challenges
        </Link>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {ACTS.map((a, i) => {
          const done = !fresh && i < 2;
          return (
            <li key={a.href}>
              <Link href={a.href} className="group flex h-full items-center gap-4 rounded-[24px] bg-white p-4 ring-1 ring-night/[0.06] transition hover:-translate-y-0.5 hover:shadow-lift">
                <span className={`inline-flex size-12 shrink-0 items-center justify-center rounded-2xl ${done ? "bg-good text-white" : a.tone}`}>
                  <Icon name={done ? "check" : a.icon} size={22} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-mute">{a.label}</span>
                  <span className={`block truncate text-[16px] font-semibold ${done ? "text-mute line-through decoration-night/25" : ""}`}>{a.title}</span>
                  <span className="block truncate text-[13px] text-mute">{a.detail}</span>
                </span>
                <span className="shrink-0 text-xs font-semibold text-faint">{done ? "Done" : `${a.mins} min`}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Stats({ fresh }: { fresh: boolean }) {
  if (fresh)
    return (
      <section aria-labelledby="stats" className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="rounded-[28px] bg-white p-6 ring-1 ring-night/[0.06]">
          <h2 id="stats" className="text-lg font-semibold">
            Getting started
          </h2>
          <ul className="mt-4 flex flex-col gap-2">
            {[
              ["Finish your first lesson", "/play/" + (currentLesson("uk", true)?.lesson.id ?? "uk-1-1")],
              ["Record yourself once", "/practice/speaking"],
              ["Save a word you like", "/practice/vocabulary"],
              ["Set a daily reminder", "/settings"],
            ].map(([t, h]) => (
              <li key={t}>
                <Link href={h} className="flex min-h-12 items-center gap-3 rounded-2xl px-2 text-[15px] font-medium hover:bg-night/[0.04]">
                  <span className="inline-flex size-6 rounded-full ring-2 ring-inset ring-night/20" aria-hidden="true" />
                  {t}
                  <Icon name="chevronRight" size={18} className="ml-auto text-faint" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col items-start justify-center gap-3 rounded-[28px] border-2 border-dashed border-night/12 p-6">
          <Icon name="progress" size={28} className="text-faint" />
          <p className="text-lg font-semibold">Your stats live here</p>
          <p className="text-[15px] text-mute">Minutes, words and speaking time appear after your first lesson. Leagues open after three.</p>
        </div>
      </section>
    );
  const stats: [string, string, IconName][] = [
    ["Minutes practised", LEARNER.minutesTotal.toLocaleString("en-GB"), "clock"],
    ["Words learned", String(LEARNER.wordsLearned), "cards"],
    ["Speaking minutes", String(LEARNER.speakingMinutes), "mic"],
    ["Lessons done", String(LEARNER.lessonsDone), "check"],
  ];
  return (
    <section aria-labelledby="stats">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 id="stats" className="display-tight text-[28px]">
          Your stats
        </h2>
        <Link href="/progress" className="text-[15px] font-semibold underline decoration-2 underline-offset-4">
          All progress
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            {stats.map(([k, v, i]) => (
              <div key={k} className="rounded-[24px] bg-white p-4 ring-1 ring-night/[0.06]">
                <Icon name={i} size={20} className="text-mute" />
                <dd className="display-tight mt-3 text-[30px] tabular">{v}</dd>
                <dt className="text-[13px] font-medium text-mute">{k}</dt>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-aura-tint p-5">
            <AuraLevel compact />
            <DemoTag className="text-aura-deep" />
          </div>
          <Link href="/revision" className="group flex items-center gap-4 rounded-[24px] bg-night p-5 text-white">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-white/10">
              <Icon name="refresh" size={22} />
            </span>
            <span className="flex-1">
              <span className="block font-semibold">12 things to revise</span>
              <span className="block text-sm text-white/65">Words and sounds you found tricky this week.</span>
            </span>
            <Icon name="arrowRight" size={20} className="transition group-hover:translate-x-1" />
          </Link>
        </div>
        <div className="rounded-[28px] bg-white p-4 ring-1 ring-night/[0.06]">
          <div className="flex items-center justify-between px-2 pt-1 pb-3">
            <div>
              <p className="font-semibold">Smooth Talker league</p>
              <p className="text-sm text-mute">3 days left this week</p>
            </div>
            <DemoTag />
          </div>
          <LeagueMini rows={6} />
          <Link href="/leaderboard" className="mt-2 flex min-h-11 items-center justify-center rounded-2xl text-sm font-semibold hover:bg-night/[0.04]">
            Full leaderboard
          </Link>
        </div>
      </div>
    </section>
  );
}

export function HomeView() {
  const s = useProto();
  const accent = useAppAccent();
  const fresh = s.fresh || s.sim.empty;
  return (
    <div className="shell-wide flex flex-col gap-10 pt-6 sm:gap-14 sm:pt-10">
      <Greeting accent={accent} fresh={fresh} name={s.name} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <ContinueCard accent={accent} fresh={fresh} />
        <TodayCard fresh={fresh} />
      </div>
      <Tracks fresh={fresh} current={accent} />
      <DailyActivities fresh={fresh} />
      <Stats fresh={fresh} />
    </div>
  );
}
