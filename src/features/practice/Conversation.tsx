"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ACCENTS } from "@/design/accents";
import { LiveWave, useRecorder } from "@/design/audio";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Button, ButtonLink, IconButton, ProgressBar, Tag } from "@/design/ui";
import { SCENARIOS, type Scenario } from "@/mock/content";
import { useProto } from "@/prototype/store";
import { useAppAccent } from "../app/accent";
import { PracticeHeader } from "./common";

type Msg = { from: "them" | "you"; text: string; note?: string; best?: boolean };

function ScenarioList() {
  const accent = useAppAccent();
  const s = useProto();
  const list = [...SCENARIOS].sort((a, b) => (a.accent === accent ? -1 : b.accent === accent ? 1 : 0));
  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <PracticeHeader title="Conversations" sub="Role-play real situations. Pick a reply, or say it out loud, and get a note on how natural it sounded." icon="chat" />
      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => {
          const locked = c.locked && s.plan !== "plus";
          const soon = c.turns.length === 0;
          return (
            <li key={c.id} data-accent={c.accent}>
              <Link href={`/practice/conversation?s=${c.id}`} className="group flex h-full flex-col gap-4 rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06] transition hover:-translate-y-1 hover:shadow-lift">
                <div className="flex items-center gap-3">
                  <span className="relative">
                    <Mascot accent={c.accent} mood="smile" size={56} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{c.partner.name}</p>
                    <p className="truncate text-sm text-mute">{c.partner.role}</p>
                  </div>
                  <AccentBadge id={c.accent} size={30} />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">{c.title}</h2>
                  <p className="text-[15px] text-mute">{c.where}</p>
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-2">
                  <Tag tone="soft">{c.level}</Tag>
                  <Tag tone="mist" icon="clock">
                    {c.minutes} min
                  </Tag>
                  {locked ? (
                    <Tag tone="aura" icon="crown">
                      Plus
                    </Tag>
                  ) : soon ? (
                    <Tag tone="mist">Preview</Tag>
                  ) : null}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Typing() {
  return (
    <div className="flex w-fit items-center gap-1 rounded-[20px] rounded-bl-md bg-white px-4 py-3.5 ring-1 ring-night/[0.06]" aria-label="Typing">
      {[0, 1, 2].map((k) => (
        <span key={k} className="size-2 animate-[cf-typing_1.2s_ease-in-out_infinite] rounded-full bg-night/40" style={{ animationDelay: `${k * 0.15}s` }} />
      ))}
    </div>
  );
}

function Chat({ sc }: { sc: Scenario }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [turn, setTurn] = useState(0);
  const [typing, setTyping] = useState(false);
  const [hints, setHints] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const rec = useRecorder({ maxMs: 2600, thinkMs: 900 });
  const end = useRef<HTMLDivElement>(null);
  const cur = sc.turns[turn];
  const done = turn >= sc.turns.length;
  const youTurns = sc.turns.filter((t) => t.from === "you").length;
  const natural = msgs.filter((m) => m.from === "you" && m.best).length;

  // Their lines arrive after a short typing beat.
  useEffect(() => {
    if (!cur || cur.from !== "them") return;
    setTyping(true);
    const t = setTimeout(
      () => {
        setTyping(false);
        setMsgs((m) => [...m, { from: "them", text: cur.text }]);
        setTurn((n) => n + 1);
      },
      reduce ? 200 : 900 + cur.text.length * 12,
    );
    return () => clearTimeout(t);
  }, [cur, reduce]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [msgs, typing, reduce]);

  const reply = (k: number) => {
    const o = cur.options![k];
    setMsgs((m) => [...m, { from: "you", text: o.text, note: o.note, best: !!o.best }]);
    setTurn((n) => n + 1);
    setSpeaking(false);
    rec.reset();
  };

  // Speaking picks the most natural reply: the transcript is simulated.
  useEffect(() => {
    if (rec.state === "done" && cur?.options) {
      const k = Math.max(0, cur.options.findIndex((o) => o.best));
      reply(k);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec.state]);

  return (
    <div data-accent={sc.accent} className="shell flex max-w-[820px] flex-col pt-4 sm:pt-8">
      <div className="sticky top-[64px] z-10 -mx-2 flex items-center gap-3 rounded-b-[24px] bg-paper/90 px-2 pt-2 pb-3 backdrop-blur lg:top-[76px]">
        <IconButton icon="arrowLeft" label="All conversations" onClick={() => router.push("/practice/conversation")} />
        <Mascot accent={sc.accent} mood={typing ? "talk" : "smile"} size={48} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[16px] font-semibold">
            <span className="sr-only">{sc.title}: chat with </span>
            {sc.partner.name} <span className="font-normal text-mute">· {sc.partner.role}</span>
          </h1>
          <ProgressBar value={turn / sc.turns.length} height={6} className="mt-1.5 max-w-[240px]" label="Conversation progress" />
        </div>
        <button type="button" onClick={() => setHints((h) => !h)} aria-pressed={hints} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${hints ? "bg-accent-tint text-accent-deep" : "text-mute hover:bg-night/5"}`}>
          <Icon name="sparkle" size={16} /> Hints
        </button>
      </div>

      <div className="mt-3 rounded-[24px] bg-accent-tint p-4 text-[15px]">
        <span className="font-semibold">{sc.where}.</span> Goal: {sc.goal}
      </div>

      <ol className="mt-6 flex flex-col gap-3 pb-72" aria-live="polite">
        {msgs.map((m, k) => (
          <motion.li key={k} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 30 }} className={`flex flex-col gap-1.5 ${m.from === "you" ? "items-end" : "items-start"}`}>
            <p className={`max-w-[85%] rounded-[22px] px-4 py-3 text-[16px] ${m.from === "you" ? "rounded-br-md bg-accent text-on-accent" : "rounded-bl-md bg-white ring-1 ring-night/[0.06]"}`}>{m.text}</p>
            {m.from === "you" && m.note && hints && (
              <p className={`flex max-w-[85%] items-start gap-1.5 rounded-2xl px-3 py-2 text-[13px] ${m.best ? "bg-good-tint text-good" : "bg-warn-tint text-[#7a4900]"}`}>
                <Icon name={m.best ? "check" : "info"} size={15} className="mt-px shrink-0" />
                {m.note}
              </p>
            )}
          </motion.li>
        ))}
        {typing && (
          <li>
            <Typing />
          </li>
        )}
        {done && (
          <motion.li initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex flex-col items-center gap-4 rounded-[32px] bg-white p-8 text-center ring-1 ring-night/[0.06]">
            <Mascot accent={sc.accent} mood="grin" size={110} bob />
            <p className="display-tight text-[32px]">Conversation complete</p>
            <p className="text-mute">
              {natural} of {youTurns} replies sounded natural. +35 Aura
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {sc.turns
                .flatMap((t) => t.options?.filter((o) => o.best).slice(0, 1) ?? [])
                .map((o) => (
                  <span key={o.text} className="rounded-full bg-accent-tint px-3 py-1.5 text-sm font-semibold text-accent-deep">
                    {o.text}
                  </span>
                ))}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Button
                variant="accent"
                icon="replay"
                onClick={() => {
                  setMsgs([]);
                  setTurn(0);
                }}
              >
                Try again
              </Button>
              <ButtonLink href="/practice/conversation" variant="light">
                Another scenario
              </ButtonLink>
            </div>
          </motion.li>
        )}
        <div ref={end} />
      </ol>

      {cur?.from === "you" && !typing && (
        <div className="fixed inset-x-0 bottom-[calc(62px+env(safe-area-inset-bottom))] z-30 border-t border-night/[0.06] bg-paper/95 backdrop-blur lg:bottom-0">
          <div className="shell flex max-w-[820px] flex-col gap-2 py-4">
            {speaking ? (
              <div className="flex flex-col items-center gap-3 py-2">
                {rec.state === "listening" ? <LiveWave levels={rec.levels} height={56} /> : <p className="text-sm text-mute">{rec.state === "thinking" ? "Listening back…" : "Tap the mic and say your reply."}</p>}
                <div className="flex items-center gap-3">
                  <Button variant="ghost" onClick={() => setSpeaking(false)}>
                    Type instead
                  </Button>
                  <button type="button" onClick={rec.toggle} disabled={rec.state === "thinking"} aria-label={rec.state === "listening" ? "Stop" : "Record reply"} className={`inline-flex size-16 items-center justify-center rounded-full shadow-[0_4px_0_var(--accent-deep)] ${rec.state === "listening" ? "bg-bad text-white" : "bg-accent text-on-accent"}`}>
                    <Icon name={rec.state === "listening" ? "stop" : "mic"} size={26} />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-mute">Your reply</p>
                  <button type="button" onClick={() => setSpeaking(true)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-accent-tint px-3 text-sm font-semibold text-accent-deep">
                    <Icon name="mic" size={16} /> Say it instead
                  </button>
                </div>
                {cur.options!.map((o, k) => (
                  <button key={o.text} type="button" onClick={() => reply(k)} className="min-h-13 rounded-[18px] bg-white px-4 py-3 text-left text-[16px] font-medium ring-2 ring-inset ring-night/10 transition hover:ring-accent">
                    {o.text}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NotReady({ sc, plus }: { sc: Scenario; plus: boolean }) {
  return (
    <div data-accent={sc.accent} className="shell flex max-w-[640px] flex-col items-center gap-4 pt-16 text-center">
      <Mascot accent={sc.accent} mood={plus ? "wink" : "calm"} size={130} bob />
      <h1 className="display-tight text-[clamp(30px,4vw,44px)]">{sc.title}</h1>
      <p className="text-[17px] text-night/75">{plus ? `Chat with ${sc.partner.name}, ${sc.partner.role.toLowerCase()}, is a Plus scenario.` : `This scenario isn't scripted in the prototype yet. Try “${SCENARIOS.find((x) => x.accent === sc.accent && x.turns.length)?.title}” to see how conversations work.`}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {plus ? (
          <ButtonLink href="/subscription" icon="crown">
            See Plus
          </ButtonLink>
        ) : (
          <ButtonLink href={`/practice/conversation?s=${SCENARIOS.find((x) => x.accent === sc.accent && x.turns.length)?.id}`} variant="accent">
            Try a scripted one
          </ButtonLink>
        )}
        <ButtonLink href="/practice/conversation" variant="light">
          All conversations
        </ButtonLink>
      </div>
      <p className="text-sm text-mute">{ACCENTS[sc.accent].long}</p>
    </div>
  );
}

export function Conversation() {
  const params = useSearchParams();
  const s = useProto();
  const sc = SCENARIOS.find((x) => x.id === params.get("s"));
  if (!sc) return <ScenarioList />;
  if (sc.locked && s.plan !== "plus") return <NotReady sc={sc} plus />;
  if (!sc.turns.length) return <NotReady sc={sc} plus={false} />;
  return <Chat key={sc.id} sc={sc} />;
}
