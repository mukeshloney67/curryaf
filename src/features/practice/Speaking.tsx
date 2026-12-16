"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { useSearchParams } from "next/navigation";
import { LiveWave } from "@/design/audio";
import { Icon } from "@/design/icons";
import { Button, ProgressBar, Segmented, Tag } from "@/design/ui";
import { SPEAKING_PROMPTS } from "@/content/library";
import { api, errorText } from "@/lib/api";
import { refreshProgress, useContent } from "@/lib/session";
import { useMic } from "@/lib/speech";
import { track } from "@/lib/track";
import type { FreeTalkFeedback } from "@/lib/types";
import { useAppAccent } from "../app/accent";
import { PracticeHeader } from "./common";
import { SpeakPanel, TypeAnswer } from "./SpeakPanel";

const SECONDS = 60;

function FreeTalk({ accent }: { accent: AccentId }) {
  const [prompt, setPrompt] = useState(() => SPEAKING_PROMPTS[new Date().getDate() % SPEAKING_PROMPTS.length]);
  const mic = useMic({ accent, maxMs: SECONDS * 1000, continuous: true });
  const [fb, setFb] = useState<FreeTalkFeedback | null>(null);
  const [said, setSaid] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const left = Math.max(0, Math.ceil(SECONDS - mic.elapsed / 1000));

  const score = async (transcript: string, seconds: number, confidence?: number) => {
    setSaid(transcript);
    setBusy(true);
    setErr(null);
    try {
      const r = await api<FreeTalkFeedback>("/api/speech/feedback", { body: { accent, prompt, transcript, seconds: Math.max(1, Math.min(300, Math.round(seconds))), confidence } });
      setFb(r);
      track("speech_try", { kind: "free" });
      refreshProgress();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  // When a recording finishes with words in it, ask for feedback.
  useEffect(() => {
    if (mic.state === "done" && mic.transcript && !fb && !busy && !said) score(mic.transcript, mic.elapsed / 1000 || 10, mic.confidence);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mic.state, mic.transcript]);

  const reset = () => {
    mic.reset();
    setFb(null);
    setSaid("");
    setErr(null);
  };

  const parts = (() => {
    if (!fb?.swaps.length) return [<span key="all">{said}</span>];
    const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(${fb.swaps.map((x) => esc(x.from)).join("|")})`, "i");
    return said.split(re).map((part, i) =>
      fb.swaps.some((x) => x.from.toLowerCase() === part.toLowerCase()) ? (
        <mark key={i} className="rounded bg-au-tint px-1 text-au-deep">
          {part}
        </mark>
      ) : (
        <span key={i}>{part}</span>
      ),
    );
  })();

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-[28px] bg-accent-tint p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="text-sm font-semibold text-accent-deep">Free talk: up to {SECONDS} seconds</p>
          <button
            type="button"
            onClick={() => {
              reset();
              setPrompt((p) => SPEAKING_PROMPTS[(SPEAKING_PROMPTS.indexOf(p) + 1) % SPEAKING_PROMPTS.length]);
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-accent-deep hover:bg-white/60"
          >
            <Icon name="shuffle" size={16} /> New prompt
          </button>
        </div>
        <p className="display-tight mt-2 text-[clamp(26px,3vw,36px)]">{prompt}</p>
        <p className="mt-2 text-[15px] text-night/70">Try to use one expression from {ACCENTS[accent].long}.</p>
      </div>
      <div className="flex flex-col items-center gap-4 rounded-[28px] bg-white p-6 ring-1 ring-night/[0.06]">
        {mic.state === "listening" ? (
          <>
            <p className="display-tight text-[44px] tabular" aria-live="off">
              0:{String(left).padStart(2, "0")}
            </p>
            <LiveWave levels={mic.levels} height={72} />
            {mic.interim && <p className="max-w-[56ch] text-center text-[15px] text-mute">{mic.interim}</p>}
          </>
        ) : mic.state === "thinking" || busy ? (
          <p className="py-8 text-mute" role="status">
            Listening back…
          </p>
        ) : fb ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex w-full flex-col gap-5">
            <div>
              <p className="text-sm font-semibold text-mute">What we heard</p>
              <p className="mt-1 text-[18px] leading-relaxed">{said ? parts : <span className="text-mute">Nothing came through. Try again a little closer to the mic.</span>}</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  ["Clarity", fb.clarity],
                  ["Pace", fb.pace],
                  ["Natural phrasing", fb.natural],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-paper p-3">
                  <p className="flex justify-between text-sm font-semibold">
                    {k} <span className="tabular">{Math.round(v * 100)}</span>
                  </p>
                  <ProgressBar value={v} height={6} className="mt-2" color={v > 0.8 ? "bg-good" : "bg-warn"} label={k} />
                </div>
              ))}
            </div>
            <p className="text-[16px] leading-relaxed">{fb.summary}</p>
            {fb.swaps.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-mute">Sound more local</p>
                <ul className="mt-2 flex flex-col gap-2">
                  {fb.swaps.map((x) => (
                    <li key={x.from + x.to} className="flex flex-wrap items-center gap-2 rounded-2xl bg-paper p-3 text-[15px]">
                      <span className="text-mute line-through">{x.from}</span>
                      <Icon name="arrowRight" size={16} className="text-mute" />
                      <span className="voice text-[20px] text-accent-deep">{x.to}</span>
                      <span className="w-full text-sm text-mute">{x.why}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs text-faint">{fb.by === "ai" ? "Feedback written by AI from your transcript. It can get things wrong." : "Quick feedback from your transcript: pace, filler words and local swaps."}</p>
          </motion.div>
        ) : mic.state === "error" ? (
          <p className="py-4 text-center text-bad" role="alert">
            {mic.error}
          </p>
        ) : mic.needsTyping && mic.state === "done" ? (
          <div className="flex w-full flex-col items-center gap-3 py-2">
            <p className="text-center text-[15px] text-mute">Your browser can&apos;t turn speech into text. Type what you said and we&apos;ll give feedback on that.</p>
            <TypeAnswer placeholder="Type your answer" label="Get feedback" onSubmit={(t) => score(t, Math.max(10, mic.elapsed / 1000))} />
          </div>
        ) : (
          <p className="py-6 text-mute">Tap record and talk. You have up to {SECONDS} seconds.</p>
        )}
        {err && (
          <p role="alert" className="text-center text-[15px] text-bad">
            {err}
          </p>
        )}
        <Button
          size="lg"
          variant={mic.state === "listening" ? "danger" : "accent"}
          icon={mic.state === "listening" ? "stop" : fb || mic.state === "done" || mic.state === "error" ? "replay" : "mic"}
          onClick={mic.state === "listening" ? mic.stop : fb || mic.state === "done" || mic.state === "error" ? reset : mic.start}
          disabled={mic.state === "thinking" || busy}
        >
          {mic.state === "listening" ? "Stop" : fb || mic.state === "done" || mic.state === "error" ? "Try again" : "Record"}
        </Button>
      </div>
    </div>
  );
}

export function Speaking() {
  const accent = useAppAccent();
  const params = useSearchParams();
  const phrases = useContent().phrases;
  const list = phrases.filter((e) => e.accent === accent);
  const [mode, setMode] = useState<"phrases" | "free">(params.get("mode") === "free" ? "free" : "phrases");
  const asked = params.get("item");
  const [i, setI] = useState(() => Math.max(0, list.findIndex((e) => e.id === asked)));
  useEffect(() => {
    const at = list.findIndex((e) => e.id === asked);
    setI(at >= 0 ? at : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accent]);
  const cur = list[Math.min(i, list.length - 1)];
  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <PracticeHeader title="Speaking" sub="Hear it, say it, see which words landed. Repeat as often as you like." icon="mic" />
      <div className="mt-6">
        <Segmented
          label="Speaking mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: "phrases", label: "Phrases" },
            { value: "free", label: "Free talk" },
          ]}
        />
      </div>
      {mode === "free" ? (
        <div className="mt-6 max-w-[760px]">
          <FreeTalk accent={accent} />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <ol className="no-scrollbar -mx-[clamp(16px,4vw,48px)] flex gap-2 overflow-x-auto px-[clamp(16px,4vw,48px)] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0" aria-label="Phrases">
            {list.map((e, k) => (
              <li key={e.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setI(k)}
                  aria-current={k === i ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-[20px] px-4 py-3 text-left transition ${k === i ? "bg-accent text-on-accent" : "bg-white ring-1 ring-night/[0.06] hover:ring-night/20"}`}
                >
                  <span className={`text-sm font-bold tabular ${k === i ? "" : "text-faint"}`}>{k + 1}</span>
                  <span className="whitespace-nowrap text-[15px] font-semibold lg:whitespace-normal">{e.text}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-10">
            {cur && (
            <AnimatePresence mode="wait">
              <motion.div key={cur.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
                <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
                  <Tag tone="soft">{cur.formality[0].toUpperCase() + cur.formality.slice(1)}</Tag>
                  <Tag tone="mist">Means: {cur.meaning}</Tag>
                </div>
                <SpeakPanel key={cur.id + accent} text={cur.text} accent={accent} size="lg" itemRef={cur.id} />
              </motion.div>
            </AnimatePresence>
            )}
            <div className="mt-8 flex justify-between border-t border-line pt-5">
              <Button variant="ghost" icon="arrowLeft" disabled={i === 0} onClick={() => setI((n) => n - 1)}>
                Previous
              </Button>
              <Button variant="soft" iconRight="arrowRight" disabled={i >= list.length - 1} onClick={() => setI((n) => n + 1)}>
                Next phrase
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
