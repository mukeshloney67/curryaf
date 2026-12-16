"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ACCENTS } from "@/design/accents";
import { LiveWave, SayButton } from "@/design/audio";
import { AccentBadge, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Button, ButtonLink, IconButton, Tag } from "@/design/ui";
import type { Scenario } from "@/content/library";
import { api, ApiError, errorText, useApi } from "@/lib/api";
import { refreshProgress, useContent, useLearner } from "@/lib/session";
import { useMic } from "@/lib/speech";
import type { Chat as ChatData, ChatEnd, ChatTurn, PracticeData } from "@/lib/types";
import { useAppAccent } from "../app/accent";
import { PracticeHeader } from "./common";

function ScenarioList() {
  const accent = useAppAccent();
  const { isPlus } = useLearner();
  const scenarios = useContent().scenarios;
  const { data } = useApi<PracticeData>("/api/practice");
  const list = [...scenarios].sort((a, b) => (a.accent === accent ? -1 : b.accent === accent ? 1 : 0));
  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <PracticeHeader title="Conversations" sub="Role-play real situations. Type or say your replies and get a note on how natural each one sounded." icon="chat" />
      {!isPlus && data?.conversationsLeft != null && (
        <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-semibold ring-1 ring-night/[0.08]">
          <Icon name="chat" size={16} /> {data.conversationsLeft} of 3 free conversations left today
        </p>
      )}
      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => {
          const locked = c.locked && !isPlus;
          return (
            <li key={c.id} data-accent={c.accent}>
              <Link href={`/practice/conversation?scenario=${encodeURIComponent(c.id)}`} className="group flex h-full flex-col gap-4 rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06] transition hover:-translate-y-1 hover:shadow-lift">
                <div className="flex items-center gap-3">
                  <Mascot accent={c.accent} mood="smile" size={56} />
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
                  {locked && (
                    <Tag tone="aura" icon="crown">
                      Plus
                    </Tag>
                  )}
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

/** Before starting: who you'll talk to, the goal, and what it costs on the free plan. */
function Intro({ sc, onStart, busy, error }: { sc: Scenario; onStart: () => void; busy: boolean; error: ApiError | null }) {
  const { isPlus } = useLearner();
  const { data } = useApi<PracticeData>("/api/practice");
  const out = error?.code === "plus_needed";
  return (
    <div data-accent={sc.accent} className="shell flex max-w-[640px] flex-col items-center gap-4 pt-12 text-center">
      <Mascot accent={sc.accent} mood="smile" size={130} bob />
      <p className="text-sm font-semibold text-accent-deep">
        {ACCENTS[sc.accent].long} · {sc.minutes} min
      </p>
      <h1 className="display-tight text-[clamp(30px,4vw,44px)]">{sc.title}</h1>
      <p className="text-[17px] text-night/75">
        You&apos;re chatting with {sc.partner.name}, {sc.partner.role.toLowerCase()}. {sc.where}.
      </p>
      <p className="rounded-[20px] bg-accent-tint px-5 py-3 text-[16px]">
        <span className="font-semibold">Your goal:</span> {sc.goal}
      </p>
      {error && (
        <p role="alert" className={`rounded-2xl p-4 text-[15px] ${out ? "bg-aura-tint text-aura-deep" : "bg-bad-tint text-bad"}`}>
          {error.message}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {out ? (
          <ButtonLink href="/subscription" icon="crown" size="lg">
            See Plus
          </ButtonLink>
        ) : (
          <Button variant="accent" size="lg" icon="chat" onClick={onStart} disabled={busy}>
            {busy ? "Starting…" : "Start conversation"}
          </Button>
        )}
        <ButtonLink href="/practice/conversation" variant="light" size="lg">
          All conversations
        </ButtonLink>
      </div>
      {!isPlus && data?.conversationsLeft != null && !out && <p className="text-sm text-mute">Uses 1 of your {data.conversationsLeft} free conversations left today.</p>}
    </div>
  );
}

function Chat({ sc }: { sc: Scenario }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [chat, setChat] = useState<ChatData | null>(null);
  const [startErr, setStartErr] = useState<ApiError | null>(null);
  const [starting, setStarting] = useState(false);
  const [messages, setMessages] = useState<ChatData["messages"]>([]);
  const [notes, setNotes] = useState<ChatData["notes"]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [hints, setHints] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [end, setEnd] = useState<ChatEnd | null>(null);
  const [finishing, setFinishing] = useState(false);
  const mic = useMic({ accent: sc.accent, maxMs: 12000 });
  const bottom = useRef<HTMLDivElement>(null);

  const start = async () => {
    setStarting(true);
    setStartErr(null);
    try {
      const c = await api<ChatData>("/api/conversations", { body: { scenarioId: sc.id } });
      setChat(c);
      setMessages(c.messages);
      setNotes(c.notes);
      setSuggestions(c.suggestions);
      refreshProgress();
    } catch (e) {
      setStartErr(e instanceof ApiError ? e : new ApiError(0, errorText(e)));
    } finally {
      setStarting(false);
    }
  };

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [messages, sending, end, reduce]);

  const send = async (say: string, spoken = false) => {
    const t = say.trim();
    if (!t || !chat || sending) return;
    setErr(null);
    setSending(true);
    setText("");
    setMessages((m) => [...m, { from: "you", text: t, at: new Date().toISOString() }]);
    try {
      const r = await api<ChatTurn>(`/api/conversations/${chat.id}/turn`, { body: { text: t, spoken } });
      setMessages(r.messages);
      setNotes((n) => [...n, r.note]);
      setSuggestions(r.suggestions);
      if (r.done) setDone(true);
    } catch (e) {
      setMessages((m) => m.slice(0, -1));
      setText(t);
      setErr(errorText(e));
    } finally {
      setSending(false);
      setSpeaking(false);
      mic.reset();
    }
  };

  // A finished recording is sent as the reply.
  useEffect(() => {
    if (mic.state === "done" && mic.transcript) send(mic.transcript, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mic.state, mic.transcript]);

  const finish = async () => {
    if (!chat || finishing) return;
    setFinishing(true);
    try {
      const r = await api<ChatEnd>(`/api/conversations/${chat.id}/finish`, { method: "POST" });
      setEnd(r);
      refreshProgress();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setFinishing(false);
    }
  };

  useEffect(() => {
    if (done && !end) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (!chat) return <Intro sc={sc} onStart={start} busy={starting} error={startErr} />;

  const youCount = messages.filter((m) => m.from === "you").length;
  let youIdx = -1;
  const good = (end?.notes ?? notes).filter((n) => n.tone === "good").length;
  const better = (end?.notes ?? notes).map((n) => n.better).filter(Boolean) as string[];

  return (
    <div data-accent={sc.accent} className="shell flex max-w-[820px] flex-col pt-4 sm:pt-8">
      <div className="sticky top-[64px] z-10 -mx-2 flex items-center gap-3 rounded-b-[24px] bg-paper/90 px-2 pt-2 pb-3 backdrop-blur lg:top-[76px]">
        <IconButton icon="arrowLeft" label="All conversations" onClick={() => router.push("/practice/conversation")} />
        <Mascot accent={sc.accent} mood={sending ? "talk" : "smile"} size={48} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[16px] font-semibold">
            <span className="sr-only">{sc.title}: chat with </span>
            {sc.partner.name} <span className="font-normal text-mute">· {sc.partner.role}</span>
          </h1>
          <p className="text-[13px] text-mute">{chat.mode === "ai" ? "AI partner: replies are written by AI and can get things wrong" : "Scripted practice"}</p>
        </div>
        <button type="button" onClick={() => setHints((h) => !h)} aria-pressed={hints} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${hints ? "bg-accent-tint text-accent-deep" : "text-mute hover:bg-night/5"}`}>
          <Icon name="sparkle" size={16} /> Hints
        </button>
      </div>

      <div className="mt-3 rounded-[24px] bg-accent-tint p-4 text-[15px]">
        <span className="font-semibold">{sc.where}.</span> Goal: {sc.goal}
      </div>

      <ol className="mt-6 flex flex-col gap-3 pb-80" aria-live="polite">
        {messages.map((m, k) => {
          if (m.from === "you") youIdx++;
          const note = m.from === "you" ? notes.find((n) => n.turn === youIdx) : undefined;
          return (
            <motion.li key={k} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 30 }} className={`flex flex-col gap-1.5 ${m.from === "you" ? "items-end" : "items-start"}`}>
              <div className={`flex max-w-[85%] items-end gap-2 ${m.from === "you" ? "flex-row-reverse" : ""}`}>
                <p className={`rounded-[22px] px-4 py-3 text-[16px] ${m.from === "you" ? "rounded-br-md bg-accent text-on-accent" : "rounded-bl-md bg-white ring-1 ring-night/[0.06]"}`}>{m.text}</p>
                {m.from === "them" && <SayButton text={m.text} accent={sc.accent} size={34} variant="white" label={`${sc.partner.name}'s line`} />}
              </div>
              {note && hints && (
                <p className={`flex max-w-[85%] flex-col gap-1 rounded-2xl px-3 py-2 text-[13px] ${note.tone === "good" ? "bg-good-tint text-good" : "bg-warn-tint text-[#7a4900]"}`}>
                  <span className="flex items-start gap-1.5">
                    <Icon name={note.tone === "good" ? "check" : "info"} size={15} className="mt-px shrink-0" />
                    {note.text}
                  </span>
                  {note.better && <span className="pl-5 font-semibold">Try: “{note.better}”</span>}
                </p>
              )}
            </motion.li>
          );
        })}
        {sending && (
          <li>
            <Typing />
          </li>
        )}
        {(end || (done && finishing)) && (
          <motion.li initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex flex-col items-center gap-4 rounded-[32px] bg-white p-8 text-center ring-1 ring-night/[0.06]">
            <Mascot accent={sc.accent} mood="grin" size={110} bob />
            <p className="display-tight text-[32px]">Conversation complete</p>
            {end ? (
              <>
                <p className="text-mute">
                  {good} of {end.notes.length} replies sounded natural.{end.goalMet ? " Goal reached." : ""} {end.aura ? `+${end.aura} Aura` : end.turns < 2 ? "Reply at least twice to earn Aura." : ""}
                </p>
                {better.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {better.slice(0, 4).map((b) => (
                      <span key={b} className="rounded-full bg-accent-tint px-3 py-1.5 text-sm font-semibold text-accent-deep">
                        {b}
                      </span>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="text-mute">Saving…</p>
            )}
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="accent" icon="replay" onClick={() => window.location.reload()}>
                Try again
              </Button>
              <ButtonLink href="/practice/conversation" variant="light">
                Another scenario
              </ButtonLink>
            </div>
          </motion.li>
        )}
        <div ref={bottom} />
      </ol>

      {!done && !end && (
        <div className="fixed inset-x-0 bottom-[calc(62px+env(safe-area-inset-bottom))] z-30 border-t border-night/[0.06] bg-paper/95 backdrop-blur lg:bottom-0">
          <div className="shell flex max-w-[820px] flex-col gap-2 py-4">
            {err && (
              <p role="alert" className="text-[14px] text-bad">
                {err}
              </p>
            )}
            {speaking ? (
              <div className="flex flex-col items-center gap-3 py-2">
                {mic.state === "listening" ? (
                  <>
                    <LiveWave levels={mic.levels} height={56} />
                    {mic.interim && <p className="text-center text-[15px] text-mute">{mic.interim}</p>}
                  </>
                ) : mic.state === "error" ? (
                  <p className="text-center text-sm text-bad">{mic.error}</p>
                ) : mic.needsTyping ? (
                  <p className="text-center text-sm text-mute">Your browser can&apos;t turn speech into text. Type your reply instead.</p>
                ) : (
                  <p className="text-sm text-mute">{mic.state === "thinking" ? "Listening back…" : "Tap the mic and say your reply."}</p>
                )}
                <div className="flex items-center gap-3">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      mic.reset();
                      setSpeaking(false);
                    }}
                  >
                    Type instead
                  </Button>
                  {!mic.needsTyping && (
                    <button
                      type="button"
                      onClick={mic.state === "listening" ? mic.stop : mic.start}
                      disabled={mic.state === "thinking" || sending}
                      aria-label={mic.state === "listening" ? "Stop" : "Record reply"}
                      className={`inline-flex size-16 items-center justify-center rounded-full shadow-[0_4px_0_var(--accent-deep)] ${mic.state === "listening" ? "bg-bad text-white" : "bg-accent text-on-accent"}`}
                    >
                      <Icon name={mic.state === "listening" ? "stop" : "mic"} size={26} />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {hints && suggestions.length > 0 && (
                  <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Suggested replies">
                    {suggestions.map((o) => (
                      <button key={o} type="button" onClick={() => send(o)} disabled={sending} className="shrink-0 rounded-full bg-white px-4 py-2 text-left text-[15px] font-medium ring-2 ring-inset ring-night/10 transition hover:ring-accent disabled:opacity-50">
                        {o}
                      </button>
                    ))}
                  </div>
                )}
                <form
                  className="flex items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(text);
                  }}
                >
                  <label htmlFor="reply" className="sr-only">
                    Your reply
                  </label>
                  <input
                    id="reply"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={400}
                    autoComplete="off"
                    placeholder="Type your reply"
                    className="min-h-13 min-w-0 flex-1 rounded-full bg-white px-5 text-base ring-2 ring-night/10 outline-none ring-inset focus:ring-night"
                  />
                  <IconButton icon="mic" label="Say it instead" onClick={() => setSpeaking(true)} className="bg-accent-tint text-accent-deep" />
                  <Button type="submit" variant="accent" disabled={!text.trim() || sending}>
                    Send
                  </Button>
                </form>
                {youCount >= 2 && (
                  <button type="button" onClick={finish} disabled={finishing} className="self-end text-sm font-semibold text-mute underline-offset-4 hover:underline">
                    Finish conversation
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function PlusOnly({ sc }: { sc: Scenario }) {
  return (
    <div data-accent={sc.accent} className="shell flex max-w-[640px] flex-col items-center gap-4 pt-16 text-center">
      <Mascot accent={sc.accent} mood="wink" size={130} bob />
      <h1 className="display-tight text-[clamp(30px,4vw,44px)]">{sc.title}</h1>
      <p className="text-[17px] text-night/75">
        Chatting with {sc.partner.name}, {sc.partner.role.toLowerCase()}, is a Plus scenario.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/subscription" icon="crown">
          See Plus
        </ButtonLink>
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
  const { isPlus } = useLearner();
  const scenarios = useContent().scenarios;
  const id = params.get("scenario") ?? params.get("s");
  const sc = scenarios.find((x) => x.id === id || x.id === `scenario:${id}`);
  if (!sc) return <ScenarioList />;
  if (sc.locked && !isPlus) return <PlusOnly sc={sc} />;
  return <Chat key={sc.id} sc={sc} />;
}
