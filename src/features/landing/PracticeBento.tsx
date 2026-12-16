"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState, type ReactNode } from "react";
import { ACCENTS, type AccentId } from "@/design/accents";
import { LiveWave, PlayButton, scoreTone, useKaraoke, Waveform } from "@/design/audio";
import { scoreSpeech } from "@/content/scoring";
import { useMic, useSpeech } from "@/lib/speech";
import { Icon, type IconName } from "@/design/icons";
import { Segmented } from "@/design/ui";
import { EXPRESSIONS, PRONUNCIATION } from "@/content/library";
import { useLandingAccent } from "./Hero";

function Tile({ icon, title, body, children, className = "", dark = false }: { icon: IconName; title: string; body: string; children: ReactNode; className?: string; dark?: boolean }) {
  return (
    <section className={`relative flex flex-col overflow-hidden rounded-[32px] p-6 sm:p-7 ${dark ? "bg-night text-white" : "bg-white ring-1 ring-night/[0.06]"} ${className}`}>
      <div className="flex items-center gap-2.5">
        <span className={`inline-flex size-9 items-center justify-center rounded-full ${dark ? "bg-white/10" : "bg-accent-tint text-accent-deep"}`}>
          <Icon name={icon} size={18} />
        </span>
        <h3 className="text-[17px] font-semibold">{title}</h3>
      </div>
      <p className={`mt-2 max-w-[42ch] text-[15px] leading-relaxed ${dark ? "text-white/70" : "text-mute"}`}>{body}</p>
      <div className="mt-5 flex flex-1 flex-col">{children}</div>
    </section>
  );
}

/* Speaking: the immersive mic */
function SpeakDemo({ accent }: { accent: AccentId }) {
  const phrase = accent === "uk" ? "Could I get a flat white, please?" : accent === "us" ? "Can I get a cold brew to go?" : "Could I grab a flat white, thanks?";
  const rec = useMic({ accent, maxMs: 6000 });
  const result = useMemo(() => (rec.state === "done" && rec.transcript ? scoreSpeech(phrase, rec.transcript, rec.confidence) : null), [rec.state, rec.transcript, rec.confidence, phrase]);
  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-6 text-center">
      <p className="voice max-w-[16ch] text-[clamp(30px,3.2vw,42px)] leading-tight" style={accent === "us" ? { fontSize: "clamp(36px,3.8vw,50px)" } : accent === "au" ? { fontSize: "clamp(24px,2.6vw,34px)" } : undefined}>
        {phrase.split(" ").map((w, i) => {
          const t = result ? scoreTone(result.words[i]?.score ?? 0) : null;
          return (
            <span key={i} className={t === "good" ? "text-[#43d39a]" : t ? "text-au underline decoration-wavy decoration-2 underline-offset-4" : ""}>
              {w}{" "}
            </span>
          );
        })}
      </p>
      <div className="h-[72px] w-full">
        {rec.state === "listening" ? (
          <LiveWave levels={rec.levels} height={72} color="var(--accent)" />
        ) : rec.state === "thinking" ? (
          <p className="pt-6 text-sm text-white/70">Checking how that sounded…</p>
        ) : result ? (
          <p className="pt-5 text-[15px] text-white/80">Green landed. Yellow needs one more go.</p>
        ) : rec.state === "error" || rec.state === "done" ? (
          <p className="pt-4 text-sm text-white/70">{rec.error ?? "This browser can't check speech. Try Chrome, Edge or Safari."}</p>
        ) : (
          <p className="pt-6 text-sm text-white/60">Tap the mic and read it out loud.</p>
        )}
      </div>
      <motion.button
        type="button"
        onClick={() => {
          if (rec.state === "done" || rec.state === "error") {
            rec.reset();
            setTimeout(rec.start, 30);
          } else rec.toggle();
        }}
        aria-label={rec.state === "listening" ? "Stop recording" : "Start recording"}
        whileTap={{ scale: 0.92 }}
        className={`relative inline-flex size-24 items-center justify-center rounded-full ${rec.state === "listening" ? "bg-bad" : "bg-accent text-on-accent"}`}
      >
        {rec.state === "listening" && (
          <>
            <span className="absolute inset-0 animate-ring rounded-full bg-bad" />
            <span className="absolute inset-0 animate-ring rounded-full bg-bad [animation-delay:.6s]" />
          </>
        )}
        <Icon name={rec.state === "listening" ? "stop" : rec.state === "done" ? "replay" : "mic"} size={34} className="relative" />
      </motion.button>
    </div>
  );
}

/* Pronunciation: where the stress lands */
function StressDemo() {
  const item = PRONUNCIATION[1];
  const [v, setV] = useState<"uk" | "us">("uk");
  const p = item[v];
  return (
    <div className="flex flex-1 flex-col gap-5">
      <Segmented
        label="Accent"
        value={v}
        onChange={setV}
        options={[
          { value: "uk", label: "British" },
          { value: "us", label: "American" },
        ]}
        size="sm"
        className="self-start"
      />
      <div className="flex flex-wrap items-end gap-1.5" aria-label={`${item.word}, ${p.respell}`}>
        {p.syllables.map((syl, i) => {
          const on = i === p.stress;
          return (
            <motion.span
              key={i}
              layout
              animate={{ y: on ? -10 : 0, scale: on ? 1.08 : 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
              className={`relative rounded-[14px] px-3 py-2 text-[clamp(20px,2.2vw,26px)] font-semibold ${on ? "bg-night text-white" : "bg-mist text-night/70"}`}
            >
              {on && <span className="absolute -top-3 left-1/2 size-2.5 -translate-x-1/2 rounded-full bg-aura" aria-hidden="true" />}
              {syl}
            </motion.span>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold">{p.respell}</span>
        <span className="text-mute">{p.ipa}</span>
      </div>
    </div>
  );
}

/* Listening: speed, transcript, waveform */
function ListenDemo({ accent }: { accent: AccentId }) {
  const [speed, setSpeed] = useState("1");
  const [tx, setTx] = useState(true);
  const line = accent === "au" ? "Hey, you keen for the beach this arvo?" : accent === "us" ? "Your flight will now depart from gate B12." : "Alright? What can I get you?";
  const p = useSpeech(line, accent, Number(speed));
  const k = useKaraoke(line, p.progress, p.playing);
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex items-center gap-3">
        <PlayButton label="listening clip" playing={p.playing} onClick={p.toggle} size={48} />
        <Waveform seed={line} bars={36} height={40} progress={p.progress} playing={p.playing} onSeek={p.seek} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label="Playback speed"
          value={speed}
          onChange={setSpeed}
          size="sm"
          options={[
            { value: "0.75", label: "0.75×" },
            { value: "1", label: "1×" },
            { value: "1.25", label: "1.25×" },
          ]}
        />
        <button type="button" onClick={() => setTx((t) => !t)} aria-pressed={tx} className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-mute hover:bg-night/[0.05]">
          <Icon name={tx ? "eye" : "eyeOff"} size={16} /> Transcript
        </button>
      </div>
      <AnimatePresence initial={false}>
        {tx && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="text-[17px] leading-snug">
            {k.words.map((w, i) => (
              <span key={i} className={`transition-colors ${i < k.current ? "text-night" : i === k.current ? "rounded bg-accent-soft text-night" : "text-night/45"}`}>
                {w}{" "}
              </span>
            ))}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Conversation: tap a reply */
function ChatDemo() {
  const [step, setStep] = useState(0);
  const msgs = [
    { from: "them", text: "Hiya! What can I get you?" },
    { from: "you", text: "Could I get a flat white, please?" },
    { from: "them", text: "Course. Eat in or take away?" },
    { from: "you", text: "Take away, cheers." },
    { from: "them", text: "Lovely, that's £3.80." },
  ];
  const shown = msgs.slice(0, 1 + step * 2);
  const reply = step < 2 ? msgs[1 + step * 2] : null;
  return (
    <div className="flex flex-1 flex-col gap-2" data-accent="uk">
      <div className="flex flex-col gap-2" aria-live="polite">
        <AnimatePresence initial={false}>
          {shown.map((m, i) => (
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 30, delay: m.from === "them" && i > 0 ? 0.5 : 0 }}
              className={`max-w-[85%] rounded-[20px] px-3.5 py-2.5 text-[15px] ${m.from === "them" ? "self-start rounded-bl-md bg-mist" : "self-end rounded-br-md bg-accent text-on-accent"}`}
            >
              {m.text}
            </motion.p>
          ))}
        </AnimatePresence>
      </div>
      <div className="mt-auto pt-3">
        {reply ? (
          <button type="button" onClick={() => setStep((s) => s + 1)} className="w-full rounded-[18px] border-2 border-dashed border-accent/40 px-3.5 py-2.5 text-left text-[15px] font-medium hover:border-accent hover:bg-accent-tint">
            <span className="block text-xs font-semibold text-mute">Tap to reply</span>
            {reply.text}
          </button>
        ) : (
          <button type="button" onClick={() => setStep(0)} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-mute hover:text-night">
            <Icon name="replay" size={16} /> Start over
          </button>
        )}
      </div>
    </div>
  );
}

/* Vocabulary: flip card */
function FlipDemo({ accent }: { accent: AccentId }) {
  const [flip, setFlip] = useState(false);
  const w = accent === "uk" ? { word: "skint", meaning: "Having no money", ex: "Can't come out, I'm skint." } : accent === "us" ? { word: "bummer", meaning: "A disappointing thing", ex: "It's cancelled? Bummer." } : { word: "arvo", meaning: "Afternoon", ex: "Catch you this arvo." };
  return (
    <button type="button" onClick={() => setFlip((f) => !f)} aria-pressed={flip} aria-label={flip ? `${w.word} means ${w.meaning}. Tap to flip back.` : `Flashcard: ${w.word}. Tap to see the meaning.`} className="relative min-h-[170px] flex-1 [perspective:900px]">
      <motion.span className="absolute inset-0 block [transform-style:preserve-3d]" animate={{ rotateY: flip ? 180 : 0 }} transition={{ type: "spring", stiffness: 260, damping: 22 }}>
        <span className="absolute inset-0 flex flex-col items-center justify-center rounded-[24px] bg-accent text-on-accent [backface-visibility:hidden]">
          <span className="voice text-[44px] leading-none" style={accent === "us" ? { fontSize: 54 } : accent === "au" ? { fontSize: 38 } : undefined}>
            {w.word}
          </span>
          <span className="mt-3 text-xs font-semibold opacity-80">Tap to flip</span>
        </span>
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-[24px] bg-night px-4 text-center text-white [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <span className="text-xl font-semibold">{w.meaning}</span>
          <span className="text-sm text-white/70">“{w.ex}”</span>
        </span>
      </motion.span>
    </button>
  );
}

/* Slang with a formality read */
function SlangDemo({ accent }: { accent: AccentId }) {
  const list = EXPRESSIONS.filter((e) => e.accent === accent).slice(0, 5);
  const [pick, setPick] = useState(0);
  const e = list[pick];
  const level = { slang: 0, casual: 1, everyday: 2, work: 3 }[e.formality];
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {list.map((x, i) => (
          <button key={x.id} type="button" onClick={() => setPick(i)} aria-pressed={pick === i} className={`min-h-10 rounded-full px-3.5 text-sm font-semibold transition-colors ${pick === i ? "bg-night text-white" : "bg-accent-tint text-accent-deep hover:bg-accent-soft"}`}>
            {x.text}
          </button>
        ))}
      </div>
      <div className="rounded-[22px] bg-paper p-4">
        <p className="text-[15px]">
          <span className="font-semibold">Means:</span> {e.meaning}
        </p>
        <p className="mt-1 text-sm text-mute">{e.when}</p>
        <div className="mt-3" aria-label={`Formality: ${e.formality}`}>
          <div className="flex gap-1" aria-hidden="true">
            {["Slang", "Casual", "Everyday", "Work"].map((l, i) => (
              <span key={l} className="flex-1">
                <span className={`block h-2 rounded-full ${i <= level ? "bg-accent" : "bg-night/10"}`} />
                <span className={`mt-1 block text-[11px] font-semibold ${i === level ? "text-night" : "text-faint"}`}>{l}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PracticeBento() {
  const { accent } = useLandingAccent();
  const A = ACCENTS[accent];
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
      <Tile icon="mic" title="Speaking" body={`Say real phrases out loud and see which words sounded ${A.name}, and which need another go.`} dark className="md:col-span-3 md:row-span-2">
        <SpeakDemo accent={accent} />
      </Tile>
      <Tile icon="wave" title="Pronunciation" body="Stress, vowels and those sneaky Ts, compared across accents." className="md:col-span-3">
        <StressDemo />
      </Tile>
      <Tile icon="headphones" title="Listening" body="Real-life clips with speed control and a transcript you can hide." className="md:col-span-3">
        <ListenDemo accent={accent} />
      </Tile>
      <Tile icon="chat" title="Conversations" body="Order coffee, ace an interview, survive small talk." className="md:col-span-2">
        <ChatDemo />
      </Tile>
      <Tile icon="cards" title="Vocabulary" body="Flashcards with sound, examples and your own saved collection." className="md:col-span-2">
        <FlipDemo accent={accent} />
      </Tile>
      <Tile icon="quote" title="Slang & expressions" body="What it means, when to say it, and when not to." className="md:col-span-2">
        <SlangDemo accent={accent} />
      </Tile>
    </div>
  );
}
