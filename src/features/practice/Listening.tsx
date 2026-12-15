"use client";

import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { ACCENTS } from "@/design/accents";
import { PlayButton, usePlayback, Waveform } from "@/design/audio";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Button, Segmented, Switch, Tag } from "@/design/ui";
import { CLIPS, type Clip } from "@/mock/content";
import { setPrefs, useProto } from "@/prototype/store";
import { useAppAccent } from "../app/accent";
import { PracticeHeader } from "./common";

function Questions({ clip }: { clip: Clip }) {
  const [picks, setPicks] = useState<(number | null)[]>(clip.questions.map(() => null));
  const done = picks.every((p) => p !== null);
  const right = picks.filter((p, i) => p === clip.questions[i].answer).length;
  return (
    <div className="flex flex-col gap-4">
      {clip.questions.map((q, qi) => {
        const pick = picks[qi];
        return (
          <fieldset key={qi} className="rounded-[24px] bg-white p-5 ring-1 ring-night/[0.06]">
            <legend className="sr-only">Question {qi + 1}</legend>
            <p className="text-[17px] font-semibold">
              {q.kind === "choice" ? (
                q.prompt
              ) : (
                <>
                  {q.before} <span className="inline-block min-w-[4em] border-b-2 border-accent text-center text-accent-deep">{pick !== null ? q.options[pick] : " "}</span> {q.after}
                </>
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {q.options.map((o, k) => {
                const state = pick === null ? "idle" : k === q.answer ? "right" : k === pick ? "wrong" : "idle";
                return (
                  <button
                    key={o}
                    type="button"
                    disabled={pick !== null}
                    onClick={() => setPicks((p) => p.map((x, i) => (i === qi ? k : x)))}
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold ring-2 ring-inset transition ${state === "right" ? "bg-good-tint text-good ring-good" : state === "wrong" ? "bg-bad-tint text-bad ring-bad" : "ring-night/12 hover:ring-night/30 disabled:opacity-50"}`}
                  >
                    {state !== "idle" && <Icon name={state === "right" ? "check" : "x"} size={16} />}
                    {o}
                  </button>
                );
              })}
            </div>
            {pick !== null && <p className="mt-3 text-[15px] text-mute">{q.why}</p>}
          </fieldset>
        );
      })}
      {done && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between gap-4 rounded-[24px] bg-night p-5 text-white" role="status">
          <p className="text-lg font-semibold">
            {right} of {clip.questions.length} right. {right === clip.questions.length ? "Sharp ears." : "Have another listen with the transcript on."}
          </p>
          <Button variant="light" className="ring-0" icon="replay" onClick={() => setPicks(clip.questions.map(() => null))}>
            Retry
          </Button>
        </motion.div>
      )}
    </div>
  );
}

export function Listening() {
  const accent = useAppAccent();
  const params = useSearchParams();
  const s = useProto();
  const list = [...CLIPS].sort((a, b) => (a.accent === accent ? -1 : b.accent === accent ? 1 : 0));
  const [id, setId] = useState(params.get("clip") ?? list[0].id);
  useEffect(() => {
    if (!params.get("clip")) setId(CLIPS.find((c) => c.accent === accent)!.id);
  }, [accent, params]);
  const clip = CLIPS.find((c) => c.id === id) ?? list[0];
  const [speed, setSpeed] = useState(String(s.prefs.speed) as "0.75" | "1" | "1.25");
  const p = usePlayback(clip.ms, Number(speed));
  const transcript = s.prefs.transcripts;
  // Which line is playing, by share of characters.
  const lens = clip.lines.map((l) => l.text.length);
  const total = lens.reduce((a, b) => a + b, 0);
  let acc = 0;
  const line = p.progress > 0 ? lens.findIndex((n) => (acc += n) / total >= p.progress) : -1;

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <PracticeHeader title="Listening" sub="Real-life clips at natural speed. Slow them down or show the words if you need to." icon="headphones" />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <ul className="flex flex-col gap-2" aria-label="Clips">
          {list.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  setId(c.id);
                  p.reset();
                }}
                aria-current={c.id === clip.id ? "true" : undefined}
                className={`flex w-full items-center gap-3 rounded-[20px] p-3 text-left transition ${c.id === clip.id ? "bg-white shadow-lift ring-2 ring-accent" : "bg-white/60 hover:bg-white"}`}
              >
                <AccentBadge id={c.accent} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.title}</span>
                  <span className="block truncate text-[13px] text-mute">
                    {c.setting} · {Math.round(c.ms / 1000)}s
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div data-accent={clip.accent} className="flex flex-col gap-6">
          <div className="rounded-[32px] bg-accent-tint p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <Tag tone="white">{ACCENTS[clip.accent].long}</Tag>
              <Tag tone="white">{clip.level}</Tag>
            </div>
            <h2 className="display-tight mt-3 text-[clamp(28px,3.4vw,40px)]">{clip.title}</h2>
            <p className="text-[15px] text-night/70">{clip.setting}</p>
            <div className="mt-5 flex min-w-0 items-center gap-4 overflow-hidden">
              <PlayButton label={clip.title} playing={p.playing} onClick={p.toggle} size={64} />
              <Waveform seed={clip.id} bars={44} height={56} progress={p.progress} playing={p.playing} onSeek={p.seek} />
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <Segmented
                label="Playback speed"
                size="sm"
                value={speed}
                onChange={(v) => {
                  setSpeed(v);
                  setPrefs({ speed: Number(v) });
                }}
                options={[
                  { value: "0.75", label: "0.75×" },
                  { value: "1", label: "1×" },
                  { value: "1.25", label: "1.25×" },
                ]}
              />
              <div className="min-w-[220px]">
                <Switch checked={transcript} onChange={(v) => setPrefs({ transcripts: v })} label="Show transcript" />
              </div>
            </div>
            <AnimatePresence initial={false}>
              {transcript && (
                <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-5 flex flex-col gap-2 overflow-hidden">
                  {clip.lines.map((l, k) => (
                    <li key={k} className={`flex gap-3 rounded-2xl px-3 py-2 transition-colors ${k === line ? "bg-white shadow-sm" : ""}`}>
                      <span className="w-20 shrink-0 text-sm font-semibold text-mute">{l.who}</span>
                      <span className={`text-[16px] ${k === line ? "font-semibold" : line > k ? "text-night/60" : ""}`}>{l.text}</span>
                    </li>
                  ))}
                </motion.ol>
              )}
            </AnimatePresence>
          </div>
          <div>
            <h3 className="mb-3 text-lg font-semibold">Check what you heard</h3>
            <Questions key={clip.id} clip={clip} />
          </div>
        </div>
      </div>
    </div>
  );
}
