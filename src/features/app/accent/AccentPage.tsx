"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { ClipPlayer } from "@/design/audio";
import { Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { ParallaxBox, Scene } from "@/design/scenes";
import { ButtonLink, IconButton, ProgressRing, Tag } from "@/design/ui";
import { useApi } from "@/lib/api";
import { useLearner, useSaved, useSetAccent } from "@/lib/session";
import type { AccentPageData } from "@/lib/types";
import { Loadable, PageSkeleton } from "../Loadable";
import { Roadmap } from "../roadmap/Roadmap";
import { KineticText } from "@/design/kinetic";

const CULTURE: Record<AccentId, [string, string][]> = {
  uk: [
    ["Sorry, but make it a reflex", "Brits say sorry when you bump into them. It's politeness, not guilt."],
    ["Understatement is a love language", "'Not bad' can mean excellent. 'Quite good' can mean disappointing. Tone does the work."],
    ["Weather is the warm-up", "Every chat starts with the weather. Agree, sigh, move on."],
  ],
  us: [
    ["Enthusiasm is the default", "'Awesome!' and 'Amazing!' are normal reactions, not exaggerations."],
    ["Small talk with strangers", "Chatting to the cashier or the person next to you in line is friendly, not strange."],
    ["Tipping talk", "In restaurants and cafés, a tip of 15–20% is expected. Learn how to ask about it."],
  ],
  au: [
    ["Shorten everything", "Breakfast is brekkie, afternoon is arvo, service station is servo."],
    ["Mates, everywhere", "'Mate' works for friends, strangers and sometimes people you're annoyed with."],
    ["Yeah, nah", "'Yeah, nah' is a polite no. 'Nah, yeah' is a yes. Context is everything."],
  ],
};

/** Visiting an accent page makes it the current accent. */
function useVisit(id: AccentId) {
  const { learner } = useLearner();
  const setAccent = useSetAccent();
  useEffect(() => {
    if (learner.accent !== id) setAccent(id);
  }, [id, learner.accent, setAccent]);
}

export function AccentPage({ id }: { id: AccentId }) {
  useVisit(id);
  const { data, error, mutate } = useApi<AccentPageData>(`/api/journey/${id}`);
  return (
    <Loadable data={data} error={error} retry={() => mutate()} skeleton={<PageSkeleton />}>
      {(d) => <AccentView id={id} d={d} />}
    </Loadable>
  );
}

function AccentView({ id, d }: { id: AccentId; d: AccentPageData }) {
  const A = ACCENTS[id];
  const { isSaved, toggle } = useSaved();
  const j = d.journey;
  const units = j.units;
  const cur = j.current && j.currentUnit ? { lesson: j.current, unit: j.currentUnit } : null;
  const fresh = j.done === 0;
  const T = d.track;
  const pct = j.pct;
  const unit = cur?.unit ?? units.find((u) => u.done < u.lessons.length) ?? units[units.length - 1];
  const pod = d.phraseOfDay;
  const saved = pod ? isSaved(pod.id) : false;
  const exprs = d.phrases;
  const clip = d.clip;
  const scenes = d.scenarios;
  if (!unit) return <p className="shell py-20 text-center text-mute">This accent&apos;s lessons are on their way.</p>;

  return (
    <div data-accent={id}>
      <section aria-labelledby="accent-title" className="grain relative overflow-hidden bg-accent-tint">
        <div className="shell-wide grid grid-cols-1 items-center gap-8 py-8 sm:py-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="relative z-[1]">
            <p className="text-[15px] font-semibold text-accent-deep">{fresh ? "Your new path" : `Stage ${unit.stage.cefr}: ${unit.stage.name}`}</p>
            <KineticText
              key={id}
              as="h1"
              id="accent-title"
              trigger="mount"
              text={A.long}
              className={`voice mt-2 leading-[0.9] ${id === "us" ? "text-[clamp(64px,10vw,140px)] uppercase" : id === "au" ? "text-[clamp(46px,7vw,96px)]" : "text-[clamp(56px,9vw,124px)]"}`}
            />
            <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-night/75">{A.pitch}</p>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <ProgressRing value={pct} size={88} stroke={10} label={`${Math.round(pct * 100)}% of the ${A.long} path`}>
                <span className="text-xl font-bold tabular">{Math.round(pct * 100)}%</span>
              </ProgressRing>
              <div>
                <p className="font-semibold">
                  {j.done} of {j.total} lessons
                </p>
                <p className="text-sm text-mute">{fresh ? `${units.length} units, beginner to local` : `${T.words} words · ${T.speakingMins} speaking minutes`}</p>
              </div>
            </div>
            {cur && (
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <ButtonLink href={`/play/${cur.lesson.id}`} variant="accent" size="lg" icon="play">
                  {fresh ? "Start your first lesson" : `Continue: ${cur.lesson.title}`}
                </ButtonLink>
                <Link href={`${A.href}/roadmap`} className="text-[15px] font-semibold underline decoration-2 underline-offset-4">
                  Full roadmap
                </Link>
              </div>
            )}
          </div>
          <ParallaxBox className="relative">
            <div className="overflow-hidden rounded-[36px] ring-4 ring-night shadow-[8px_8px_0_0_var(--accent)]">
              <div className="aspect-[400/260]">
                <Scene id={id} label={`Illustration of ${A.place}`} />
              </div>
            </div>
            <div className="absolute -bottom-6 left-4 sm:left-8">
              <Mascot accent={id} mood="grin" size={112} bob />
            </div>
          </ParallaxBox>
        </div>
      </section>

      <div className="shell-wide grid grid-cols-1 gap-10 pt-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14">
        <div>
          <div className="mb-6 flex items-end justify-between gap-3">
            <h2 className="display-tight text-[28px]">{fresh ? "Your first unit" : "This unit"}</h2>
            <Link href={`${A.href}/roadmap`} className="inline-flex min-h-10 items-center gap-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">
              All {units.length} units
            </Link>
          </div>
          <Roadmap units={[unit]} accent={id} />
          {(() => {
            const after = units[units.indexOf(unit) + 1];
            return (
              after && (
                <div className="mt-8 flex items-center gap-4 rounded-[24px] border-2 border-dashed border-night/12 p-5">
                  <Icon name="lock" size={22} className="text-faint" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-mute">Up next: Unit {after.n}</p>
                    <p className="font-semibold">{after.title}</p>
                  </div>
                  <Tag tone="mist">{after.stage.cefr}</Tag>
                </div>
              )
            );
          })()}
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-28 lg:self-start" aria-label={`${A.name} extras`}>
          {pod && (
            <section aria-labelledby="pod" className="rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06]">
              <div className="flex items-start justify-between gap-3">
                <h2 id="pod" className="text-sm font-semibold text-mute">
                  Phrase of the day
                </h2>
                <IconButton
                  icon="bookmark"
                  label={saved ? "Remove from saved" : "Save phrase"}
                  aria-pressed={saved}
                  onClick={() => toggle(pod.id)}
                  className={saved ? "text-accent-deep [&_svg]:fill-current" : ""}
                />
              </div>
              <p className="voice mt-1 text-[clamp(28px,3vw,36px)] leading-tight">{pod.text}</p>
              <p className="mt-2 text-[15px] text-night/75">{pod.meaning}</p>
              <p className="mt-1 text-sm text-mute">“{pod.example}”</p>
              <ClipPlayer text={pod.example || pod.text} accent={id} className="mt-4" />
            </section>
          )}

          <section aria-labelledby="locals" className="rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06]">
            <div className="flex items-center justify-between">
              <h2 id="locals" className="font-semibold">
                Say it like a local
              </h2>
              <Link href="/practice/slang" className="text-sm font-semibold underline underline-offset-4">
                More
              </Link>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {exprs.map((e) => (
                <li key={e.id}>
                  <Link href={`/practice/slang?item=${encodeURIComponent(e.id)}`} className="inline-flex min-h-10 items-center rounded-full bg-accent-tint px-4 text-[15px] font-semibold text-accent-deep transition hover:bg-accent hover:text-on-accent">
                    {e.text}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="culture" className="rounded-[28px] bg-night p-5 text-white">
            <h2 id="culture" className="font-semibold">
              Culture notes
            </h2>
            <ul className="mt-3 flex flex-col divide-y divide-white/10">
              {CULTURE[id].map(([t, b]) => (
                <li key={t} className="py-3 first:pt-0 last:pb-0">
                  <p className="font-semibold">{t}</p>
                  <p className="mt-0.5 text-[15px] text-white/70">{b}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="more" className="flex flex-col gap-2">
            <h2 id="more" className="sr-only">
              Practise in {A.long}
            </h2>
            {clip && (
            <Link href={`/practice/listening?item=${encodeURIComponent(clip.id)}`} className="flex items-center gap-4 rounded-[24px] bg-white p-4 ring-1 ring-night/[0.06] transition hover:-translate-y-0.5">
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-accent-tint text-accent-deep">
                <Icon name="headphones" size={22} />
              </span>
              <span className="flex-1">
                <span className="block text-[13px] font-semibold text-mute">Listening</span>
                <span className="block font-semibold">{clip.title}</span>
              </span>
              <Icon name="chevronRight" size={18} className="text-faint" />
            </Link>
            )}
            {scenes.map((c) => (
              <Link key={c.id} href={`/practice/conversation?scenario=${encodeURIComponent(c.id)}`} className="flex items-center gap-4 rounded-[24px] bg-white p-4 ring-1 ring-night/[0.06] transition hover:-translate-y-0.5">
                <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-accent-tint text-accent-deep">
                  <Icon name="chat" size={22} />
                </span>
                <span className="flex-1">
                  <span className="block text-[13px] font-semibold text-mute">Conversation</span>
                  <span className="block font-semibold">{c.title}</span>
                </span>
                {c.locked ? <Tag tone="aura" icon="crown">Plus</Tag> : <Icon name="chevronRight" size={18} className="text-faint" />}
              </Link>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}

export function RoadmapPage({ id }: { id: AccentId }) {
  const { data, error, mutate } = useApi<AccentPageData>(`/api/journey/${id}`);
  return (
    <Loadable data={data} error={error} retry={() => mutate()}>
      {(d) => <RoadmapView id={id} units={d.journey.units} />}
    </Loadable>
  );
}

function RoadmapView({ id, units }: { id: AccentId; units: AccentPageData["journey"]["units"] }) {
  const A = ACCENTS[id];
  const LEGEND: Record<AccentId, string> = {
    uk: `Your line runs through ${units.length} units. Each station is a lesson.`,
    us: `${units.length} routes, one road trip. Each exit is a lesson.`,
    au: `A coastal walk in ${units.length} stretches. Each buoy is a lesson.`,
  };
  return (
    <div data-accent={id} className="shell pt-6 sm:pt-10">
      <Link href={A.href} className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-mute hover:text-night">
        <Icon name="arrowLeft" size={18} /> {A.long}
      </Link>
      <KineticText key={id} as="h1" trigger="mount" pace="title" text="Your roadmap" className={`voice mt-3 leading-[0.95] ${id === "us" ? "text-[clamp(48px,7vw,88px)] uppercase" : id === "au" ? "text-[clamp(36px,5vw,64px)]" : "text-[clamp(36px,8.5vw,80px)]"}`} />
      <p className="mt-3 max-w-[52ch] text-[17px] text-night/75">{LEGEND[id]} Lessons open in order; the next three are always open.</p>
      <div className="mt-10 max-w-[760px]">
        <Roadmap units={units} accent={id} />
      </div>
    </div>
  );
}
