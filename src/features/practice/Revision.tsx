"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { PlayButton, usePlayback } from "@/design/audio";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Confetti, toast } from "@/design/overlay";
import { Button, ButtonLink, DemoTag, IconButton, ProgressBar, ProgressRing } from "@/design/ui";
import { GRAMMAR, PRONUNCIATION, WORDS } from "@/mock/content";
import { toggleSaved, useProto } from "@/prototype/store";
import { useAppAccent } from "../app/accent";
import { KineticText } from "@/design/kinetic";

/* ── Example revision data (made up for the prototype) ───────────────── */

const WEAK_WORDS: { id: string; missed: number; strength: 1 | 2 | 3; seen: string }[] = [
  { id: "quid", missed: 3, strength: 1, seen: "Yesterday" },
  { id: "ballpark", missed: 2, strength: 2, seen: "2 days ago" },
  { id: "servo", missed: 3, strength: 1, seen: "Yesterday" },
  { id: "brolly", missed: 1, strength: 3, seen: "Monday" },
  { id: "sketchy", missed: 2, strength: 2, seen: "Last week" },
  { id: "togs", missed: 2, strength: 1, seen: "Today" },
];
const WEAK_SOUNDS: { id: string; accent: AccentId; best: number }[] = [
  { id: "advertisement", accent: "uk", best: 0.58 },
  { id: "water", accent: "us", best: 0.64 },
  { id: "schedule", accent: "au", best: 0.69 },
];
const WEAK_GRAMMAR: { id: string; right: number; of: number }[] = [
  { id: "have-got", right: 2, of: 5 },
  { id: "team", right: 1, of: 3 },
  { id: "gotten", right: 3, of: 6 },
];
/** Items due per day, starting today (Thursday in the example week). */
const DUE = [
  { day: "Today", n: 12 },
  { day: "Fri", n: 5 },
  { day: "Sat", n: 3 },
  { day: "Sun", n: 8 },
  { day: "Mon", n: 2 },
  { day: "Tue", n: 6 },
  { day: "Wed", n: 4 },
];

type Item = { kind: "word" | "sound" | "pattern"; accent: AccentId; front: string; sub: string; back: string; extra: string };

function buildDeck(): Item[] {
  const words: Item[] = WEAK_WORDS.map(({ id }) => {
    const w = WORDS.find((x) => x.id === id)!;
    return { kind: "word", accent: w.accent, front: w.word, sub: "What does it mean?", back: w.meaning, extra: w.example };
  });
  const sounds: Item[] = WEAK_SOUNDS.map(({ id, accent }) => {
    const p = PRONUNCIATION.find((x) => x.id === id)!;
    const v = p[accent];
    return { kind: "sound", accent, front: p.word, sub: `How does it sound in ${ACCENTS[accent].long}?`, back: v.respell, extra: `${v.ipa} · ${p.focus}` };
  });
  const patterns: Item[] = WEAK_GRAMMAR.map(({ id }) => {
    const g = GRAMMAR.find((x) => x.id === id)!;
    return { kind: "pattern", accent: "uk", front: g.prompt, sub: "Fill the gap", back: g.options[g.answer], extra: g.why };
  });
  // Interleave so the same kind doesn't come three times in a row.
  return [words[0], sounds[0], words[1], patterns[0], words[2], sounds[1], words[3], patterns[1], words[4], sounds[2], words[5], patterns[2]];
}

const KIND_LABEL = { word: "Word", sound: "Sound", pattern: "Pattern" } as const;

/* ── Strength meter ──────────────────────────────────────────────────── */

function Strength({ n }: { n: 1 | 2 | 3 }) {
  const label = ["", "Shaky", "Getting there", "Nearly there"][n];
  return (
    <span className="inline-flex items-center gap-2" title={label}>
      <span className="flex items-end gap-[3px]" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`w-[5px] rounded-full ${i <= n ? (n === 1 ? "bg-bad" : n === 2 ? "bg-warn" : "bg-good") : "bg-night/10"}`} style={{ height: 6 + i * 4 }} />
        ))}
      </span>
      <span className="text-[13px] font-semibold text-mute">{label}</span>
    </span>
  );
}

/* ── Due strip ───────────────────────────────────────────────────────── */

function DueStrip() {
  const reduce = useReducedMotion();
  const max = Math.max(...DUE.map((d) => d.n));
  const ink = ["bg-uk", "bg-us", "bg-au"];
  return (
    <figure className="m-0">
      <ol className="grid grid-cols-7 items-end gap-2 sm:gap-3" aria-label="Items due this week">
        {DUE.map((d, di) => (
          <li key={d.day} className="flex flex-col items-center gap-2">
            <span className="flex h-[120px] flex-col-reverse items-center justify-start gap-[3px]" aria-hidden="true">
              {Array.from({ length: d.n }).map((_, i) => (
                <motion.span
                  key={i}
                  className={`block h-[7px] w-6 rounded-full sm:w-8 ${di === 0 ? ink[(i + di) % 3] : "bg-white/25"}`}
                  initial={reduce ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + di * 0.05 + i * 0.02 }}
                  style={{ height: Math.max(5, (110 / max) * 0.7) }}
                />
              ))}
            </span>
            <span className={`text-[13px] font-semibold ${di === 0 ? "text-white" : "text-white/55"}`}>{d.day}</span>
            <span className={`text-[13px] tabular ${di === 0 ? "text-au" : "text-white/55"}`}>
              {d.n}
              <span className="sr-only"> items</span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/* ── Review mode ─────────────────────────────────────────────────────── */

function SoundPlay({ text, size = 52, variant = "white" }: { text: string; size?: number; variant?: "white" | "soft" }) {
  const p = usePlayback(1300);
  return <PlayButton label={text} playing={p.playing} onClick={p.toggle} size={size} variant={variant} />;
}

function Review({ onExit }: { onExit: () => void }) {
  const [deck] = useState(buildDeck);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [tricky, setTricky] = useState<number[]>([]);
  const [fire, setFire] = useState(0);
  const reduce = useReducedMotion();
  const finished = i >= deck.length;
  const item = deck[Math.min(i, deck.length - 1)];

  const grade = (gotIt: boolean) => {
    if (!gotIt) setTricky((t) => [...t, i]);
    setShown(false);
    const next = i + 1;
    setI(next);
    if (next >= deck.length && gotIt && tricky.length === 0) setFire((f) => f + 1);
  };

  if (finished) {
    const got = deck.length - tricky.length;
    return (
      <div className="mx-auto flex max-w-[560px] flex-col items-center gap-5 py-10 text-center">
        <Confetti fire={fire} count={80} />
        <Mascot size={120} mood={tricky.length <= 3 ? "grin" : "calm"} />
        <h2 className="display text-[clamp(40px,6vw,60px)]">Review done</h2>
        <p className="text-[17px] text-night/75">
          {got} of {deck.length} felt solid. {tricky.length ? `The ${tricky.length} tricky ${tricky.length === 1 ? "one comes" : "ones come"} back tomorrow; the rest move further out.` : "Everything moves further out. Nice work."}
        </p>
        {tricky.length > 0 && (
          <ul className="flex flex-wrap justify-center gap-2">
            {tricky.map((t) => (
              <li key={t} data-accent={deck[t].accent} className="rounded-full bg-accent-tint px-3 py-1.5 text-[14px] font-semibold text-accent-deep">
                {deck[t].kind === "pattern" ? deck[t].back : deck[t].front}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row">
          <Button variant="soft" block onClick={onExit}>
            Back to revision
          </Button>
          <ButtonLink href="/practice" variant="primary" block>
            More practice
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-5 py-4">
      <div className="flex items-center gap-3">
        <IconButton icon="x" label="Stop reviewing" onClick={onExit} />
        <ProgressBar value={i / deck.length} label="Review progress" />
        <span className="text-sm font-semibold text-mute tabular">
          {i + 1}/{deck.length}
        </span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={i}
          data-accent={item.accent}
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 40, rotate: 1.5 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -40, rotate: -1.5 }}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          className="flex min-h-[380px] flex-col rounded-[36px] bg-accent p-6 text-on-accent shadow-float sm:p-8"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-semibold">{KIND_LABEL[item.kind]}</span>
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <AccentBadge id={item.accent} size={22} /> {ACCENTS[item.accent].name}
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
            <p className={item.kind === "pattern" ? "display-tight text-[clamp(24px,3.4vw,34px)]" : "voice text-[clamp(44px,8vw,64px)] leading-none"}>{item.front}</p>
            <p className="opacity-80">{item.sub}</p>
            {item.kind === "sound" && <SoundPlay text={item.front} />}
            <AnimatePresence>
              {shown && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-3 w-full rounded-[24px] bg-white p-5 text-night">
                  <p className="text-[22px] font-semibold">{item.back}</p>
                  <p className="mt-1 text-night/70">{item.extra}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </AnimatePresence>
      {shown ? (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="soft" size="lg" block onClick={() => grade(false)}>
            Still tricky
          </Button>
          <Button variant="primary" size="lg" block onClick={() => grade(true)}>
            Got it
          </Button>
        </div>
      ) : (
        <Button variant="primary" size="lg" block icon="eye" onClick={() => setShown(true)}>
          Show answer
        </Button>
      )}
      <p className="text-center text-[14px] text-mute">Be honest: tricky items come back sooner.</p>
    </div>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────── */

export function Revision() {
  const s = useProto();
  const accent = useAppAccent();
  const fresh = s.fresh || s.sim.empty;
  const [reviewing, setReviewing] = useState(false);

  if (reviewing)
    return (
      <div className="shell-wide pt-6 sm:pt-10">
        <Review onExit={() => setReviewing(false)} />
      </div>
    );

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <Link href="/practice" className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-mute hover:text-night">
        <Icon name="arrowLeft" size={18} /> Practice
      </Link>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <KineticText as="h1" trigger="mount" pace="title" text="Revision" className="display text-[clamp(36px,8.5vw,80px)]" />
          <p className="mt-2 max-w-[54ch] text-[17px] text-night/75">Made from the words, sounds and patterns you got wrong. A few minutes most days beats an hour once a week.</p>
        </div>
        {!fresh && <DemoTag className="self-start sm:self-end" />}
      </div>

      {fresh ? (
        <div className="mt-10 flex flex-col items-center gap-4 rounded-[36px] bg-white px-6 py-14 text-center ring-1 ring-night/[0.06]">
          <Mascot size={110} mood="calm" accent={accent} />
          <h2 className="display-tight text-[32px]">Nothing to revise yet</h2>
          <p className="max-w-[44ch] text-night/75">When you miss a word or a sound in a lesson, it lands here so you can come back to it at the right time.</p>
          <ButtonLink href="/home" variant="primary" icon="play">
            Start a lesson
          </ButtonLink>
        </div>
      ) : (
        <>
          <section className="mt-8 grid grid-cols-1 gap-6 overflow-hidden rounded-[36px] bg-night p-6 text-white sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center" aria-labelledby="queue-h">
            <div>
              <h2 id="queue-h" className="display-tight text-[clamp(30px,3.6vw,44px)]">
                12 items due today
              </h2>
              <p className="mt-2 max-w-[40ch] text-white/75">Six words, three sounds and three patterns. About four minutes. Each one you get right waits longer before it comes back.</p>
              <Button variant="accent" size="lg" icon="play" className="mt-6" onClick={() => setReviewing(true)} data-accent="au">
                Start review
              </Button>
            </div>
            <DueStrip />
          </section>

          <div className="mt-10 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <section aria-labelledby="words-h">
              <h2 id="words-h" className="mb-4 text-xl font-semibold">
                Words that slipped
              </h2>
              <ul className="flex flex-col gap-2.5">
                {WEAK_WORDS.map(({ id, missed, strength, seen }) => {
                  const w = WORDS.find((x) => x.id === id)!;
                  const saved = s.saved.includes(id);
                  return (
                    <li key={id} data-accent={w.accent} className="flex items-center gap-4 rounded-[24px] bg-white p-3 pr-4 ring-1 ring-night/[0.06] sm:p-4">
                      <SoundPlay text={w.word} size={44} variant="soft" />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-x-2">
                          <span className="voice text-[26px] leading-tight">{w.word}</span>
                          <AccentBadge id={w.accent} size={18} />
                        </p>
                        <p className="truncate text-[15px] text-night/70">{w.meaning}</p>
                      </div>
                      <div className="hidden flex-col items-end gap-1 sm:flex">
                        <Strength n={strength} />
                        <span className="text-[13px] text-mute">
                          Missed {missed}× · {seen}
                        </span>
                      </div>
                      <IconButton
                        icon="bookmark"
                        label={saved ? `Remove ${w.word} from saved` : `Save ${w.word}`}
                        aria-pressed={saved}
                        className={saved ? "text-accent-deep [&_svg]:fill-current" : ""}
                        onClick={() => {
                          toggleSaved(id);
                          toast(saved ? "Removed from saved words" : "Saved to your words", { icon: "bookmark" });
                        }}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="flex flex-col gap-8">
              <section aria-labelledby="sounds-h">
                <h2 id="sounds-h" className="mb-4 text-xl font-semibold">
                  Sounds to work on
                </h2>
                <ul className="flex flex-col gap-2.5">
                  {WEAK_SOUNDS.map(({ id, accent: a, best }) => {
                    const p = PRONUNCIATION.find((x) => x.id === id)!;
                    return (
                      <li key={id} data-accent={a}>
                        <Link href={`/practice/pronunciation?w=${id}`} className="group flex items-center gap-4 rounded-[24px] bg-white p-4 ring-1 ring-night/[0.06] transition hover:ring-accent/40">
                          <ProgressRing value={best} size={52} stroke={5} color={best < 0.65 ? "#CC2457" : "#B86E00"} label={`Best score ${Math.round(best * 100)}`}>
                            <span className="text-[13px] font-bold tabular">{Math.round(best * 100)}</span>
                          </ProgressRing>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2 font-semibold">
                              {p.word} <AccentBadge id={a} size={18} />
                            </span>
                            <span className="block text-[14px] text-mute">{p.focus}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-accent-deep">
                            Drill it <Icon name="arrowRight" size={16} className="transition group-hover:translate-x-0.5" />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
              <section aria-labelledby="patterns-h">
                <h2 id="patterns-h" className="mb-4 text-xl font-semibold">
                  Patterns
                </h2>
                <ul className="flex flex-col gap-2.5">
                  {WEAK_GRAMMAR.map(({ id, right, of }) => {
                    const g = GRAMMAR.find((x) => x.id === id)!;
                    return (
                      <li key={id}>
                        <Link href="/practice/grammar" className="group flex flex-col gap-2 rounded-[24px] bg-white p-4 ring-1 ring-night/[0.06] transition hover:ring-night/20">
                          <span className="flex items-center justify-between gap-3">
                            <span className="font-semibold">{g.topic}</span>
                            <span className="text-[14px] text-mute tabular">
                              {right} of {of} right
                            </span>
                          </span>
                          <ProgressBar value={right / of} height={6} color={right / of < 0.5 ? "bg-bad" : "bg-warn"} label={`${g.topic} accuracy`} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
