"use client";

import Link from "next/link";
import { ACCENTS, type AccentId } from "@/design/accents";
import { ClipPlayer } from "@/design/audio";
import { Mascot } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { ButtonLink, Tag } from "@/design/ui";
import { EXPRESSIONS, WORDS } from "@/mock/content";
import { KIND, type LessonKind, unitsFor } from "@/mock/learning";
import { useProto } from "@/prototype/store";
import { LockedLesson, Player } from "./Player";
import { KineticText } from "@/design/kinetic";

export function useLesson(id: string) {
  const s = useProto();
  const accent = id.split("-")[0] as AccentId;
  if (!["au", "uk", "us"].includes(accent)) return null;
  const units = unitsFor(accent, s.fresh || s.sim.empty);
  for (const u of units) {
    const l = u.lessons.find((x) => x.id === id);
    if (l) return { lesson: l, unit: u, units };
  }
  return null;
}

export function PlayView({ id }: { id: string }) {
  const s = useProto();
  const r = useLesson(id);
  if (!r) return <LessonMissing />;
  const plusLocked = !!r.lesson.plus && s.plan !== "plus";
  if (r.lesson.status === "locked" || plusLocked) return <LockedLesson lesson={r.lesson} plus={plusLocked} />;
  return <Player lesson={r.lesson} unit={r.unit} />;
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

const FLOW: [IconName, string][] = [
  ["headphones", "Listen to a clip"],
  ["cards", "Learn a new word"],
  ["layers", "Match expressions"],
  ["pen", "Fill the gap"],
  ["mic", "Say it out loud"],
];

export function LessonDetail({ id }: { id: string }) {
  const s = useProto();
  const r = useLesson(id);
  if (!r) return <LessonMissing />;
  const { lesson: l, unit: u } = r;
  const A = ACCENTS[l.accent];
  const K = KIND[l.kind];
  const plusLocked = !!l.plus && s.plan !== "plus";
  const locked = l.status === "locked";
  const words = WORDS.filter((w) => w.accent === l.accent).slice(0, 3);
  const ex = EXPRESSIONS.filter((e) => e.accent === l.accent).slice(0, 2);
  const prev = u.lessons[l.index - 2];
  const next = u.lessons[l.index];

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
          <p className="mt-3 text-[17px] text-night/75">
            Lesson {l.index} of {u.lessons.length} · {K.verb}
          </p>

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
                {l.status === "done" ? "Practise again" : l.status === "current" ? "Start lesson" : "Start lesson"}
              </ButtonLink>
            )}
          </div>

          <section aria-labelledby="learn" className="mt-10">
            <h2 id="learn" className="text-lg font-semibold">
              You&apos;ll learn
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {LEARN[l.kind].map((t) => (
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
            <ol className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-5">
              {FLOW.map(([i, t], n) => (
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
          <section aria-labelledby="preview" className="rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06]">
            <h2 id="preview" className="font-semibold">
              Sneak peek
            </h2>
            <ul className="mt-3 flex flex-col gap-4">
              {ex.map((e) => (
                <li key={e.id}>
                  <p className="voice text-[24px] leading-tight">{e.text}</p>
                  <p className="text-sm text-mute">{e.meaning}</p>
                  <ClipPlayer text={e.text} className="mt-2" bars={28} height={28} />
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
              {words.map((w) => (
                <span key={w.id} className="rounded-full bg-accent-tint px-3 py-1.5 text-sm font-semibold text-accent-deep">
                  {w.word}
                </span>
              ))}
            </div>
          </section>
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
