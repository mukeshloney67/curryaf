"use client";

/*
 * Named LessonPages, not LessonViews: under that old name webpack gave this module the id 0, and
 * Next's client manifest skips a module whose id is 0, so the lesson pages failed to render in
 * production. If a page ever fails with "Could not find the module … in the React Client
 * Manifest", check for a client module with id 0 in .next/static/chunks/0-*.js.
 */

import Link from "next/link";
import { ACCENTS } from "@/design/accents";
import { ClipPlayer } from "@/design/audio";
import { Mascot } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { ButtonLink, Skeleton, Tag } from "@/design/ui";
import { KIND, type LessonKind } from "@/content/curriculum";
import { KineticText } from "@/design/kinetic";
import { useApi } from "@/lib/api";
import type { LessonData } from "@/lib/types";
import { LoadError, PageSkeleton } from "../app/Loadable";
import { LockedLesson, Player } from "./Player";

function useLesson(id: string) {
  return useApi<LessonData>(`/api/lessons/${encodeURIComponent(id)}`, { revalidateOnFocus: false, revalidateIfStale: false });
}

export function PlayView({ id }: { id: string }) {
  const { data, error, mutate } = useLesson(id);
  if (error?.status === 404) return <LessonMissing />;
  if (error && !data) return <LoadError error={error} retry={() => mutate()} />;
  if (!data)
    return (
      <div className="shell flex max-w-[860px] flex-col gap-6 pt-6" aria-busy="true" aria-label="Loading lesson">
        <Skeleton className="h-4 w-full rounded-full" />
        <Skeleton className="mx-auto mt-10 size-36 rounded-full" />
        <Skeleton className="mx-auto h-32 w-full max-w-[480px] rounded-[28px]" />
      </div>
    );
  if (data.access !== "open") return <LockedLesson lesson={data.lesson} plus={data.access === "plus"} />;
  return <Player key={data.lesson.id} data={data} />;
}

function LessonMissing() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <Mascot mood="wow" size={120} />
      <h1 className="display-tight text-[36px]">We can&apos;t find that lesson</h1>
      <p className="text-mute">It may have moved. Your path has everything that&apos;s available.</p>
      <ButtonLink href="/home">Go home</ButtonLink>
    </div>
  );
}

const LEARN: Record<LessonKind, string[]> = {
  words: ["New everyday words with audio", "How they change between accents", "One example to use today"],
  listen: ["A real-life clip at natural speed", "Picking out key words", "What locals actually mean"],
  sounds: ["The sound that trips people up", "Side-by-side comparisons", "A quick drill with feedback"],
  speak: ["A line to say out loud", "Which words land and which need work", "A tip for your trickiest sound"],
  slang: ["Expressions locals use", "How casual or rude each one is", "When not to use them"],
  chat: ["A role-play with hints", "Natural replies to choose from", "Feedback on how you sounded"],
  grammar: ["One pattern, explained simply", "Where the accents differ", "Quick practice"],
  check: ["A mixed review of the unit", "Listening, words and speaking", "Unlocks the next unit"],
};

const STEP_FLOW: Record<string, [IconName, string]> = {
  listen: ["headphones", "Listen to a clip"],
  card: ["cards", "Learn something new"],
  match: ["layers", "Match the meanings"],
  gap: ["pen", "Fill the gap"],
  choice: ["chat", "Pick the right reply"],
  speak: ["mic", "Say it out loud"],
};
const DEFAULT_FLOW = ["listen", "card", "match", "gap", "speak"];

export function LessonDetail({ id }: { id: string }) {
  const { data, error, mutate } = useLesson(id);
  if (error?.status === 404) return <LessonMissing />;
  if (error && !data) return <LoadError error={error} retry={() => mutate()} />;
  if (!data) return <PageSkeleton rows={2} />;
  return <Detail d={data} />;
}

function Detail({ d }: { d: LessonData }) {
  const { lesson: l, unit: u } = d;
  const A = ACCENTS[l.accent];
  const K = KIND[l.kind];
  const plusLocked = d.access === "plus";
  const locked = d.access === "locked";
  const cards = Object.values(d.cards);
  const peek = cards.slice(0, 2);
  const chips = cards.slice(2, 8);
  const prev = d.prev;
  const next = d.next;
  const flow = [...new Set((d.steps.length ? d.steps.map((s) => s.t) : DEFAULT_FLOW).filter((t) => t in STEP_FLOW))].map((t) => STEP_FLOW[t]);
  const learn = d.learn.length ? d.learn : LEARN[l.kind];

  return (
    <div data-accent={l.accent} className="shell pt-6 sm:pt-10">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[15px] font-semibold text-mute">
        <Link href={A.href} className="hover:text-night">
          {A.long}
        </Link>
        <Icon name="chevronRight" size={16} />
        <Link href={`${A.href}/roadmap`} className="hover:text-night">
          Unit {u.n}: {u.title}
        </Link>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Tag tone="soft" icon={K.icon}>
              {K.label}
            </Tag>
            <Tag tone="mist" icon="clock">
              {l.minutes} min
            </Tag>
            <Tag tone="aura" icon="aura">
              +{l.aura} Aura
            </Tag>
            {l.plus && (
              <Tag tone="night" icon="crown">
                Plus
              </Tag>
            )}
            {l.status === "done" && (
              <Tag tone="good" icon="check">
                Done
              </Tag>
            )}
          </div>
          <KineticText key={l.id} as="h1" trigger="mount" pace="title" text={l.title} className="display mt-4 text-[clamp(40px,6vw,76px)]" />
          <p className="mt-3 text-[17px] text-night/75">{d.summary || `Lesson ${l.index} of unit ${u.n}: ${K.verb}`}</p>
          {d.best && (
            <p className="mt-2 text-[15px] text-mute">
              Your best: {d.best.correct} of {d.best.total} right · played {d.best.completions} {d.best.completions === 1 ? "time" : "times"}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-4">
            {locked ? (
              <div className="flex items-center gap-3 rounded-[20px] bg-mist px-5 py-4 text-[15px] font-semibold text-mute">
                <Icon name="lock" size={20} /> Finish the lessons before this one to unlock it.
              </div>
            ) : plusLocked ? (
              <ButtonLink href="/subscription" size="lg" icon="crown">
                Unlock with Plus
              </ButtonLink>
            ) : (
              <ButtonLink href={`/play/${l.id}`} variant="accent" size="lg" icon={l.status === "done" ? "replay" : "play"}>
                {l.status === "done" ? "Play again" : "Start lesson"}
              </ButtonLink>
            )}
          </div>

          <section aria-labelledby="learn" className="mt-10">
            <h2 id="learn" className="text-lg font-semibold">
              You&apos;ll learn
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {learn.map((t) => (
                <li key={t} className="flex items-center gap-3 text-[16px]">
                  <Icon name="check" size={18} className="text-good" /> {t}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="flow" className="mt-10">
            <h2 id="flow" className="text-lg font-semibold">
              How it goes
            </h2>
            <ol className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(120px,1fr))]">
              {flow.map(([i, t], n) => (
                <li key={t} className="flex items-center gap-3 rounded-[20px] bg-white p-3 ring-1 ring-night/[0.06] sm:flex-col sm:items-start">
                  <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-accent-tint text-accent-deep">
                    <Icon name={i} size={20} />
                  </span>
                  <span className="text-[14px] font-medium">
                    <span className="text-mute">{n + 1}. </span>
                    {t}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          {peek.length > 0 && (
            <section aria-labelledby="preview" className="rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06]">
              <h2 id="preview" className="font-semibold">
                Sneak peek
              </h2>
              <ul className="mt-3 flex flex-col gap-4">
                {peek.map((e) => (
                  <li key={e.id}>
                    <p className="voice text-[24px] leading-tight">{e.word}</p>
                    <p className="text-sm text-mute">{e.meaning}</p>
                    <ClipPlayer text={e.example || e.word} accent={l.accent} className="mt-2" bars={28} height={28} />
                  </li>
                ))}
              </ul>
              {chips.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                  {chips.map((w) => (
                    <span key={w.id} className="rounded-full bg-accent-tint px-3 py-1.5 text-sm font-semibold text-accent-deep">
                      {w.word}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}
          <div className="grid grid-cols-2 gap-3">
            {prev ? (
              <Link href={`/lesson/${prev.id}`} className="flex flex-col gap-1 rounded-[20px] bg-white p-4 ring-1 ring-night/[0.06] hover:ring-night/20">
                <span className="flex items-center gap-1 text-[13px] font-semibold text-mute">
                  <Icon name="arrowLeft" size={14} /> Previous
                </span>
                <span className="truncate font-semibold">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={`/lesson/${next.id}`} className="flex flex-col items-end gap-1 rounded-[20px] bg-white p-4 text-right ring-1 ring-night/[0.06] hover:ring-night/20">
                <span className="flex items-center gap-1 text-[13px] font-semibold text-mute">
                  Next <Icon name="arrowRight" size={14} />
                </span>
                <span className="w-full truncate font-semibold">{next.title}</span>
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
