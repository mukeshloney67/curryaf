"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { SayButton } from "@/design/audio";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Confetti } from "@/design/overlay";
import { Button, ButtonLink, IconButton, ProgressBar, ProgressRing } from "@/design/ui";
import type { Clip, Expression, GrammarItem, PronItem, Scenario, Word } from "@/content/library";
import { api, ApiError, errorText, useApi } from "@/lib/api";
import { refreshProgress, useLearner, useSaved } from "@/lib/session";
import type { RevisionCard, RevisionData } from "@/lib/types";
import { useAppAccent } from "../app/accent";
import { ago } from "../app/AppShell";
import { Loadable } from "../app/Loadable";
import { KineticText } from "@/design/kinetic";

type Kind = "word" | "sound" | "pattern" | "clip" | "chat";
type Item = { id: string; kind: Kind; accent: AccentId; front: string; sub: string; back: string; extra: string; say?: string | string[] };

const NOUN: Record<Kind, [string, string]> = { word: ["word", "words"], sound: ["sound", "sounds"], pattern: ["pattern", "patterns"], clip: ["clip", "clips"], chat: ["conversation line", "conversation lines"] };
const KIND_LABEL: Record<Kind, string> = { word: "Word", sound: "Sound", pattern: "Pattern", clip: "Listening", chat: "Conversation" };

/** One revision card, whatever kind of item it came from. */
function cardFor(c: RevisionCard, mine: AccentId): Item {
  const accent = (c.accent ?? mine) as AccentId;
  const base = { id: c.id, accent };
  switch (c.type) {
    case "word": {
      const w = c.item as unknown as Word;
      return { ...base, kind: "word", front: w.word, sub: "What does it mean?", back: w.meaning, extra: w.example, say: w.word };
    }
    case "phrase": {
      const e = c.item as unknown as Expression;
      return { ...base, kind: "word", front: e.text, sub: "What does it mean?", back: e.meaning, extra: e.example, say: e.text };
    }
    case "sound": {
      const p = c.item as unknown as PronItem;
      const v = p[accent];
      return { ...base, kind: "sound", front: p.word, sub: `How does it sound in ${ACCENTS[accent].long}?`, back: v?.respell ?? p.word, extra: `${v?.ipa ?? ""} · ${p.focus}`, say: p.word };
    }
    case "grammar": {
      const g = c.item as unknown as GrammarItem;
      return { ...base, kind: "pattern", front: g.prompt, sub: "Fill the gap", back: g.options[g.answer], extra: g.why };
    }
    case "clip": {
      const k = c.item as unknown as Clip;
      const q = k.questions[0];
      const answer = q ? q.options[q.answer] : "";
      return { ...base, kind: "clip", front: k.title, sub: q?.kind === "choice" ? q.prompt : "Listen again: what's being said?", back: answer || k.lines.map((l) => l.text).join(" "), extra: q?.why ?? k.setting, say: k.lines.map((l) => l.text) };
    }
    case "scenario": {
      const sc = c.item as unknown as Scenario;
      const turn = sc.turns.find((t) => t.from === "you" && t.options?.length);
      const them = sc.turns.find((t) => t.from === "them");
      const best = turn?.options?.find((o) => o.best) ?? turn?.options?.[0];
      return { ...base, kind: "chat", front: them ? `“${them.text}”` : sc.title, sub: `${sc.partner.name} says this. What's a natural reply?`, back: best?.text ?? sc.goal, extra: best?.note ?? sc.goal, say: them?.text };
    }
    default: {
      const x = c.item as Record<string, unknown>;
      return { ...base, kind: "word", front: String(x.idea ?? x.title ?? c.id), sub: "Remember this one?", back: String(x[accent] ?? x.note ?? ""), extra: String(x.note ?? "") };
    }
  }
}

const dayLabel = (iso: string, i: number) => (i === 0 ? "Today" : new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "Asia/Kolkata" }));

/* ── Strength meter ──────────────────────────────────────────────────── */

function Strength({ box }: { box: number }) {
  const n = box <= 1 ? 1 : box <= 3 ? 2 : 3;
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

function DueStrip({ week }: { week: RevisionData["week"] }) {
  const reduce = useReducedMotion();
  const DUE = week.map((d, i) => ({ day: dayLabel(d.day, i), n: d.n }));
  const max = Math.max(1, ...DUE.map((d) => d.n));
  const shown = (n: number) => Math.min(n, 14);
  const ink = ["bg-uk", "bg-us", "bg-au"];
  return (
    <figure className="m-0">
      <ol className="grid grid-cols-7 items-end gap-2 sm:gap-3" aria-label="Items due this week">
        {DUE.map((d, di) => (
          <li key={d.day} className="flex flex-col items-center gap-2">
            <span className="flex h-[120px] flex-col-reverse items-center justify-start gap-[3px]" aria-hidden="true">
              {Array.from({ length: shown(d.n) }).map((_, i) => (
                <motion.span
                  key={i}
                  className={`block h-[7px] w-6 rounded-full sm:w-8 ${di === 0 ? ink[(i + di) % 3] : "bg-white/25"}`}
                  initial={reduce ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + di * 0.05 + i * 0.02 }}
                  style={{ height: Math.max(5, (110 / Math.min(max, 14)) * 0.7) }}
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

function Review({ deck, onExit }: { deck: Item[]; onExit: () => void }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [tricky, setTricky] = useState<number[]>([]);
  const [fire, setFire] = useState(0);
  const [busy, setBusy] = useState(false);
  const [limitHit, setLimitHit] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const finished = i >= deck.length || !!limitHit;
  const item = deck[Math.min(i, deck.length - 1)];

  const grade = async (gotIt: boolean) => {
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      await api("/api/review", { body: { item: item.id, right: gotIt } });
    } catch (e) {
      setBusy(false);
      if (e instanceof ApiError && e.code === "plus_needed") {
        setLimitHit(e.message);
        refreshProgress();
        return;
      }
      setErr(errorText(e));
      return;
    }
    setBusy(false);
    if (!gotIt) setTricky((t) => [...t, i]);
    setShown(false);
    const next = i + 1;
    setI(next);
    if (next >= deck.length) {
      refreshProgress();
      if (gotIt && tricky.length === 0) setFire((f) => f + 1);
    }
  };

  if (finished) {
    return (
      <div className="mx-auto flex max-w-[560px] flex-col items-center gap-5 py-10 text-center">
        <Confetti fire={fire} count={80} />
        <Mascot size={120} mood={tricky.length <= 3 ? "grin" : "calm"} />
        <h2 className="display text-[clamp(40px,6vw,60px)]">{limitHit ? "That's today's free cards" : "Review done"}</h2>
        {limitHit && (
          <p className="rounded-2xl bg-aura-tint p-4 text-[15px] text-aura-deep">
            {limitHit}{" "}
            <Link href="/subscription" className="font-semibold underline underline-offset-2">
              See Plus
            </Link>
          </p>
        )}
        <p className="text-[17px] text-night/75">
          {Math.min(i, deck.length) - tricky.length} of {Math.min(i, deck.length)} felt solid. {tricky.length ? `The ${tricky.length} tricky ${tricky.length === 1 ? "one comes" : "ones come"} back tomorrow; the rest move further out.` : "Everything moves further out. Nice work."}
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
            {item.say && <SayButton text={Array.isArray(item.say) ? item.say.join(" ") : item.say} accent={item.accent} size={52} variant="white" label={item.front} />}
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
      {err && (
        <p role="alert" className="text-center text-[15px] text-bad">
          {err}
        </p>
      )}
      {shown ? (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="soft" size="lg" block onClick={() => grade(false)} disabled={busy}>
            Still tricky
          </Button>
          <Button variant="primary" size="lg" block onClick={() => grade(true)} disabled={busy}>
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
  const { data, error, mutate } = useApi<RevisionData>("/api/review");
  return (
    <Loadable data={data} error={error} retry={() => mutate()}>
      {(d) => <RevisionPage d={d} />}
    </Loadable>
  );
}

function RevisionPage({ d }: { d: RevisionData }) {
  const accent = useAppAccent();
  const { learner } = useLearner();
  const { isSaved, toggle } = useSaved();
  const [reviewing, setReviewing] = useState(false);
  const fresh = d.total === 0;
  const due = useMemo(() => d.due.map((c) => cardFor(c, learner.accent)), [d.due, learner.accent]);
  const deck = useMemo(() => (d.left === null ? due : due.slice(0, d.left)), [due, d.left]);
  const weakWords = d.weak.filter((c) => c.type === "word" || c.type === "phrase");
  const weakSounds = d.weak.filter((c) => c.type === "sound");
  const weakPatterns = d.weak.filter((c) => c.type === "grammar" || c.type === "clip" || c.type === "scenario");
  const counts = (["word", "sound", "pattern", "clip", "chat"] as Kind[])
    .map((k) => [k, due.filter((x) => x.kind === k).length] as const)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${n} ${NOUN[k][n === 1 ? 0 : 1]}`);

  if (reviewing)
    return (
      <div className="shell-wide pt-6 sm:pt-10">
        <Review deck={deck} onExit={() => setReviewing(false)} />
      </div>
    );

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <Link href="/practice" className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-mute hover:text-night">
        <Icon name="arrowLeft" size={18} /> Practice
      </Link>
      <div className="mt-2">
        <KineticText as="h1" trigger="mount" pace="title" text="Revision" className="display text-[clamp(36px,8.5vw,80px)]" />
        <p className="mt-2 max-w-[54ch] text-[17px] text-night/75">Made from the words, sounds and patterns you got wrong. A few minutes most days beats an hour once a week.</p>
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
                {due.length ? `${due.length} ${due.length === 1 ? "item" : "items"} due today` : "All caught up"}
              </h2>
              <p className="mt-2 max-w-[40ch] text-white/75">
                {due.length
                  ? `${counts.join(", ")}. About ${Math.max(1, Math.round((deck.length * 15) / 60))} minutes. Each one you get right waits longer before it comes back.`
                  : "Nothing is due today. The strip shows what's coming back this week."}
              </p>
              {d.left !== null && due.length > 0 && (
                <p className="mt-2 text-[14px] text-white/60">
                  {d.left > 0 ? `Free plan: ${d.left} of ${d.limit} cards left today.` : `You've used today's ${d.limit} free cards.`}{" "}
                  <Link href="/subscription" className="font-semibold underline underline-offset-2">
                    Plus has no limit
                  </Link>
                </p>
              )}
              {deck.length > 0 && (
                <Button variant="accent" size="lg" icon="play" className="mt-6" onClick={() => setReviewing(true)} data-accent="au">
                  Start review
                </Button>
              )}
            </div>
            <DueStrip week={d.week} />
          </section>

          <div className="mt-10 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <section aria-labelledby="words-h">
              <h2 id="words-h" className="mb-4 text-xl font-semibold">
                Words that slipped
              </h2>
              {weakWords.length === 0 ? (
                <p className="rounded-[24px] bg-white p-5 text-mute ring-1 ring-night/[0.06]">No shaky words right now. Nice.</p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {weakWords.map((c) => {
                    const it = cardFor(c, learner.accent);
                    const saved = isSaved(c.id);
                    return (
                      <li key={c.id} data-accent={it.accent} className="flex items-center gap-4 rounded-[24px] bg-white p-3 pr-4 ring-1 ring-night/[0.06] sm:p-4">
                        <SayButton text={it.front} accent={it.accent} size={44} />
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-x-2">
                            <span className="voice text-[26px] leading-tight">{it.front}</span>
                            <AccentBadge id={it.accent} size={18} />
                          </p>
                          <p className="truncate text-[15px] text-night/70">{it.back}</p>
                        </div>
                        <div className="hidden flex-col items-end gap-1 sm:flex">
                          <Strength box={c.box} />
                          <span className="text-[13px] text-mute">
                            Missed {c.misses}× · {ago(c.lastSeen)}
                          </span>
                        </div>
                        <IconButton
                          icon="bookmark"
                          label={saved ? `Remove ${it.front} from saved` : `Save ${it.front}`}
                          aria-pressed={saved}
                          className={saved ? "text-accent-deep [&_svg]:fill-current" : ""}
                          onClick={() => toggle(c.id)}
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <div className="flex flex-col gap-8">
              {weakSounds.length > 0 && (
                <section aria-labelledby="sounds-h">
                  <h2 id="sounds-h" className="mb-4 text-xl font-semibold">
                    Sounds to work on
                  </h2>
                  <ul className="flex flex-col gap-2.5">
                    {weakSounds.map((c) => {
                      const p = c.item as unknown as PronItem;
                      const best = c.hits + c.misses ? c.hits / (c.hits + c.misses) : 0;
                      return (
                        <li key={c.id} data-accent={learner.accent}>
                          <Link href={`/practice/pronunciation?item=${encodeURIComponent(c.id)}`} className="group flex items-center gap-4 rounded-[24px] bg-white p-4 ring-1 ring-night/[0.06] transition hover:ring-accent/40">
                            <ProgressRing value={best} size={52} stroke={5} color={best < 0.5 ? "#CC2457" : "#B86E00"} label={`${Math.round(best * 100)}% right so far`}>
                              <span className="text-[13px] font-bold tabular">{Math.round(best * 100)}</span>
                            </ProgressRing>
                            <span className="min-w-0 flex-1">
                              <span className="block font-semibold">{p.word}</span>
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
              )}
              {weakPatterns.length > 0 && (
                <section aria-labelledby="patterns-h">
                  <h2 id="patterns-h" className="mb-4 text-xl font-semibold">
                    Patterns and listening
                  </h2>
                  <ul className="flex flex-col gap-2.5">
                    {weakPatterns.map((c) => {
                      const it = cardFor(c, learner.accent);
                      const of = c.hits + c.misses;
                      const href = c.type === "grammar" ? "/practice/grammar" : c.type === "clip" ? `/practice/listening?item=${encodeURIComponent(c.id)}` : `/practice/conversation?scenario=${encodeURIComponent(c.id)}`;
                      const title = c.type === "grammar" ? (c.item as unknown as GrammarItem).topic : it.front;
                      return (
                        <li key={c.id}>
                          <Link href={href} className="group flex flex-col gap-2 rounded-[24px] bg-white p-4 ring-1 ring-night/[0.06] transition hover:ring-night/20">
                            <span className="flex items-center justify-between gap-3">
                              <span className="font-semibold">{title}</span>
                              <span className="shrink-0 text-[14px] text-mute tabular">
                                {c.hits} of {of} right
                              </span>
                            </span>
                            <ProgressBar value={of ? c.hits / of : 0} height={6} color={of && c.hits / of < 0.5 ? "bg-bad" : "bg-warn"} label={`${title} accuracy`} />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
