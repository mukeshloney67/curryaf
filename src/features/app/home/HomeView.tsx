"use client";

import Link from "next/link";
import { ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Scene } from "@/design/scenes";
import { ButtonLink, ProgressBar, ProgressRing, Tag } from "@/design/ui";
import { KIND } from "@/content/curriculum";
import { KineticText } from "@/design/kinetic";
import { useApi } from "@/lib/api";
import { useLearner, useSetAccent } from "@/lib/session";
import type { Home } from "@/lib/types";
import { AuraLevel, LeagueMini, WeekDots } from "../../progress/widgets";
import { GREETINGS } from "../accent";
import { Loadable, PageSkeleton } from "../Loadable";

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

function daysLeft(iso: string) {
  const d = Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
  return d <= 1 ? "Ends today" : `${d} days left this week`;
}

function Greeting({ accent, fresh, name }: { accent: AccentId; fresh: boolean; name: string }) {
  const g = GREETINGS[accent](name);
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <KineticText
          key={accent + String(fresh)}
          as="h1"
          trigger="mount"
          text={fresh ? `Welcome, ${name}!` : g.hi}
          className={`voice leading-[0.95] ${accent === "us" ? "text-[clamp(52px,7vw,92px)]" : accent === "au" ? "text-[clamp(38px,5.2vw,68px)]" : "text-[clamp(46px,6.2vw,84px)]"} ${accent === "au" ? "text-au-deep" : "text-accent"}`}
        />
        <p className="mt-3 max-w-[44ch] text-[18px] text-night/75">{fresh ? "Your path is ready. Start your first lesson: it takes about five minutes." : g.nudge}</p>
      </div>
      <div className="hidden shrink-0 sm:block">
        <Mascot accent={accent} mood={fresh ? "wow" : "grin"} size={128} bob />
      </div>
    </div>
  );
}

function ContinueCard({ data }: { data: Home }) {
  const accent = data.accent;
  const cur = data.continue;
  if (!cur)
    return (
      <section aria-labelledby="continue" data-accent={accent} className="flex flex-col justify-center gap-4 rounded-[36px] bg-accent p-6 text-on-accent sm:p-9">
        <Tag tone="white" icon="trophy">
          Path complete
        </Tag>
        <h2 id="continue" className="display-tight text-[clamp(30px,3.6vw,46px)]">
          You&apos;ve finished every {ACCENTS[accent].long} lesson
        </h2>
        <p className="max-w-[46ch] opacity-85">Keep it sharp with revision and conversations, or start another accent.</p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/revision" variant="light" icon="refresh" className="ring-0">
            Revise
          </ButtonLink>
          <ButtonLink href="/practice/conversation" variant="light" icon="chat" className="ring-0">
            Have a conversation
          </ButtonLink>
        </div>
      </section>
    );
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
            Unit {unit.n}: {unit.title}
          </Tag>
          <Tag tone="white" icon={K.icon}>
            {K.label}
          </Tag>
        </div>
        <div>
          <p className="text-[15px] font-semibold opacity-80">{data.fresh ? "Your first lesson" : "Up next"}</p>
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
            {data.fresh ? "Start lesson" : "Continue"}
          </ButtonLink>
          <Link href={`/lesson/${lesson.id}`} className="text-[15px] font-semibold underline decoration-2 underline-offset-4">
            Lesson details
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <ProgressBar value={unit.total ? unit.done / unit.total : 0} color={accent === "au" ? "bg-night" : "bg-white"} track={accent === "au" ? "bg-night/15" : "bg-white/25"} height={8} label={`Unit ${unit.n} progress`} />
          <span className="shrink-0 text-sm font-semibold tabular">
            {unit.done}/{unit.total}
          </span>
        </div>
      </div>
    </section>
  );
}

function TodayCard({ today }: { today: Home["today"] }) {
  const { minutes, goal, streak, doneToday, week, weekday } = today;
  const left = Math.max(0, goal - minutes);
  return (
    <section aria-labelledby="today" className="flex flex-col gap-5 rounded-[36px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-7">
      <div>
        <h2 id="today" className="text-lg font-semibold">
          Today
        </h2>
        <p className="text-sm text-mute">
          {minutes} of {goal} minutes
        </p>
      </div>
      <div className="flex items-center gap-5">
        <ProgressRing value={goal ? Math.min(1, minutes / goal) : 0} size={96} stroke={11} color="var(--color-flame)" label={`${minutes} of ${goal} minutes done today`}>
          <span className="display-tight text-2xl tabular">{minutes}</span>
        </ProgressRing>
        <div>
          <p className="flex items-center gap-1.5 text-[17px] font-semibold">
            <Icon name="flame" size={20} className={streak ? "text-flame" : "text-faint"} />
            {streak ? `${streak}-day streak` : "No streak yet"}
          </p>
          <p className="mt-1 text-sm text-mute">
            {!streak ? "Practise today to start one." : !doneToday ? "Practise today to keep it going." : left ? `${left} more minutes hits your goal.` : "Goal done for today. Nice."}
          </p>
        </div>
      </div>
      <WeekDots week={week} today={weekday} goal={goal} />
      <ButtonLink href="/challenges" variant="soft" block icon="play" className="mt-auto">
        Daily challenges
      </ButtonLink>
    </section>
  );
}

function Tracks({ data }: { data: Home }) {
  const setAccent = useSetAccent();
  return (
    <section aria-labelledby="tracks">
      <h2 id="tracks" className="display-tight mb-4 text-[28px]">
        Your accents
      </h2>
      <ul className="no-scrollbar -mx-[clamp(16px,4vw,48px)] flex snap-x gap-4 overflow-x-auto px-[clamp(16px,4vw,48px)] pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {data.tracks.map((t) => {
          const A = ACCENTS[t.accent];
          const on = t.accent === data.accent;
          return (
            <li key={t.accent} data-accent={t.accent} className="w-[80%] shrink-0 snap-start md:w-auto">
              <Link
                href={A.href}
                onClick={() => setAccent(t.accent)}
                className={`group flex h-full flex-col gap-4 rounded-[28px] p-5 transition hover:-translate-y-1 ${on ? "bg-accent-tint ring-2 ring-accent" : "bg-white ring-1 ring-night/[0.06] hover:ring-night/15"}`}
              >
                <div className="flex items-center justify-between">
                  <AccentBadge id={t.accent} size={44} />
                  <ProgressRing value={t.pct} size={64} stroke={7} color={A.ink} label={`${Math.round(t.pct * 100)}% of ${A.long}`}>
                    <span className="text-[15px] font-bold tabular">{Math.round(t.pct * 100)}%</span>
                  </ProgressRing>
                </div>
                <div>
                  <p className={`voice leading-tight ${t.accent === "us" ? "text-[30px]" : t.accent === "au" ? "text-[22px]" : "text-[27px]"}`}>{A.long}</p>
                  <p className="mt-1 text-sm text-mute">{t.done ? `${t.done} of ${t.total} lessons` : "Not started"}</p>
                </div>
                {t.next && (
                  <p className="mt-auto flex items-center gap-2 border-t border-night/[0.07] pt-3 text-sm">
                    <Icon name={KIND[t.next.kind].icon} size={16} className="text-accent-deep" />
                    <span className="min-w-0 flex-1 truncate font-medium">Next: {t.next.title}</span>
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

type Act = { href: string; icon: IconName; label: string; title: string; detail: string; mins: number; tone: string; task?: string };

function DailyActivities({ daily }: { daily: Home["daily"] }) {
  const list: Act[] = [
    { href: "/challenges#word", icon: "cards", label: "Word of the day", title: daily.word?.word ?? "", detail: daily.word?.meaning ?? "", mins: 1, tone: "bg-uk-tint text-uk", task: "word" },
    { href: "/challenges#slang", icon: "quote", label: "Expression of the day", title: daily.phrase?.text ?? "", detail: daily.phrase?.meaning ?? "", mins: 1, tone: "bg-au-tint text-au-deep", task: "slang" },
    { href: "/challenges#listen", icon: "headphones", label: "Listening challenge", title: daily.clip?.title ?? "", detail: daily.clip?.setting ?? "", mins: 2, tone: "bg-us-tint text-us", task: "listen" },
    { href: "/challenges#speak", icon: "mic", label: "Speaking challenge", title: daily.prompt, detail: "Up to a minute, out loud", mins: 1, tone: "bg-flame-tint text-flame", task: "speak" },
  ];
  if (daily.sound) list.push({ href: `/practice/pronunciation?item=${encodeURIComponent(daily.sound.id)}`, icon: "wave", label: "Pronunciation drill", title: daily.sound.word, detail: daily.sound.focus, mins: 2, tone: "bg-aura-tint text-aura" });
  if (daily.scenario)
    list.push({ href: `/practice/conversation?scenario=${encodeURIComponent(daily.scenario.id)}`, icon: "chat", label: "Conversation", title: daily.scenario.title, detail: `${daily.scenario.partner.name}, ${daily.scenario.partner.role}`, mins: daily.scenario.minutes, tone: "bg-good-tint text-good" });
  const acts = list.filter((a) => a.title);
  return (
    <section aria-labelledby="daily">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="daily" className="display-tight text-[28px]">
            Today&apos;s practice
          </h2>
          <p className="text-sm text-mute">Short and sweet. New ones every day at midnight IST.</p>
        </div>
        <Link href="/challenges" className="inline-flex min-h-10 items-center gap-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">
          Daily challenges
        </Link>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {acts.map((a) => {
          const done = !!a.task && daily.done.includes(a.task as (typeof daily.done)[number]);
          return (
            <li key={a.label}>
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

function Checklist({ data }: { data: Home }) {
  return (
    <section aria-labelledby="stats" className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="rounded-[28px] bg-white p-6 ring-1 ring-night/[0.06]">
        <h2 id="stats" className="text-lg font-semibold">
          Getting started
        </h2>
        <ul className="mt-4 flex flex-col gap-2">
          {data.checklist.map((c) => (
            <li key={c.id}>
              <Link href={c.href} className="flex min-h-12 items-center gap-3 rounded-2xl px-2 text-[15px] font-medium hover:bg-night/[0.04]">
                {c.done ? (
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-good text-white" aria-label="Done">
                    <Icon name="check" size={14} />
                  </span>
                ) : (
                  <span className="inline-flex size-6 rounded-full ring-2 ring-inset ring-night/20" aria-label="Not done yet" />
                )}
                <span className={c.done ? "text-mute line-through decoration-night/25" : ""}>{c.label}</span>
                <Icon name="chevronRight" size={18} className="ml-auto text-faint" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col items-start justify-center gap-3 rounded-[28px] border-2 border-dashed border-night/12 p-6">
        <Icon name="progress" size={28} className="text-faint" />
        <p className="text-lg font-semibold">Your stats live here</p>
        <p className="text-[15px] text-mute">Minutes, words and speaking time show up once you finish your first lesson.</p>
      </div>
    </section>
  );
}

function Stats({ data }: { data: Home }) {
  const { stats } = data;
  const tiles: [string, string, IconName][] = [
    ["Minutes practised", stats.minutesTotal.toLocaleString("en-GB"), "clock"],
    ["Words learned", String(stats.wordsLearned), "cards"],
    ["Speaking minutes", String(stats.speakingMinutes), "mic"],
    ["Lessons done", String(stats.lessonsDone), "check"],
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
            {tiles.map(([k, v, i]) => (
              <div key={k} className="rounded-[24px] bg-white p-4 ring-1 ring-night/[0.06]">
                <Icon name={i} size={20} className="text-mute" />
                <dd className="display-tight mt-3 text-[30px] tabular">{v}</dd>
                <dt className="text-[13px] font-medium text-mute">{k}</dt>
              </div>
            ))}
          </dl>
          <div className="rounded-[24px] bg-aura-tint p-5">
            <AuraLevel aura={stats.level.aura} compact />
          </div>
          {data.due > 0 ? (
            <Link href="/revision" className="group flex items-center gap-4 rounded-[24px] bg-night p-5 text-white">
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-white/10">
                <Icon name="refresh" size={22} />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">
                  {data.due} {data.due === 1 ? "thing" : "things"} to revise
                </span>
                <span className="block text-sm text-white/65">Words and sounds you found tricky, back at the right time.</span>
              </span>
              <Icon name="arrowRight" size={20} className="transition group-hover:translate-x-1" />
            </Link>
          ) : data.weak ? (
            <Link href={data.weak.href} className="group flex items-center gap-4 rounded-[24px] bg-night p-5 text-white">
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-white/10">
                <Icon name="target" size={22} />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">Nothing to revise today</span>
                <span className="block text-sm text-white/65">
                  {data.weak.name} is your trickiest skill right now ({Math.round(data.weak.value * 100)}%). Practise it?
                </span>
              </span>
              <Icon name="arrowRight" size={20} className="transition group-hover:translate-x-1" />
            </Link>
          ) : null}
        </div>
        <div className="rounded-[28px] bg-white p-4 ring-1 ring-night/[0.06]">
          {data.league ? (
            <>
              <div className="px-2 pt-1 pb-3">
                <p className="font-semibold">{data.league.tierName} league</p>
                <p className="text-sm text-mute">
                  {daysLeft(data.league.endsAt)} · {data.league.size} {data.league.size === 1 ? "learner" : "learners"}
                </p>
              </div>
              <LeagueMini rows={data.league.rows} />
              <Link href="/leaderboard" className="mt-2 flex min-h-11 items-center justify-center rounded-2xl text-sm font-semibold hover:bg-night/[0.04]">
                Full leaderboard
              </Link>
            </>
          ) : (
            <div className="flex h-full flex-col items-start justify-center gap-2 p-3">
              <Icon name="trophy" size={26} className="text-faint" />
              <p className="font-semibold">Leagues</p>
              <p className="text-sm text-mute">Earn Aura this week to join a league of 20 learners.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function HomeView() {
  const { user } = useLearner();
  const { data, error, mutate } = useApi<Home>("/api/home");
  return (
    <Loadable data={data} error={error} retry={() => mutate()} skeleton={<PageSkeleton />}>
      {(d) => (
        <div className="shell-wide flex flex-col gap-10 pt-6 sm:gap-14 sm:pt-10" data-accent={d.accent}>
          <Greeting accent={d.accent} fresh={d.fresh} name={firstName(user.name)} />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
            <ContinueCard data={d} />
            <TodayCard today={d.today} />
          </div>
          <Tracks data={d} />
          <DailyActivities daily={d.daily} />
          {d.fresh ? <Checklist data={d} /> : <Stats data={d} />}
        </div>
      )}
    </Loadable>
  );
}
