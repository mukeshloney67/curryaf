"use client";

import Link from "next/link";
import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ACCENTS } from "@/design/accents";
import { PlayButton } from "@/design/audio";
import { Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Button, Chip, IconButton, ProgressBar } from "@/design/ui";
import type { Word } from "@/content/library";
import { useContent, useSaved } from "@/lib/session";
import { useSpeech } from "@/lib/speech";
import { useAppAccent } from "../app/accent";
import { PracticeHeader, savePractice, useStopwatch } from "./common";

function Card({ word, onSwipe, top }: { word: Word; onSwipe: (know: boolean) => void; top: boolean }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const knowO = useTransform(x, [20, 120], [0, 1]);
  const learnO = useTransform(x, [-120, -20], [1, 0]);
  const [flip, setFlip] = useState(false);
  const p = useSpeech(word.word, word.accent);
  const { isSaved, toggle } = useSaved();
  const saved = isSaved(word.id);
  const end = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 120 || info.velocity.x > 600) onSwipe(true);
    else if (info.offset.x < -120 || info.velocity.x < -600) onSwipe(false);
  };
  return (
    <motion.div
      className="absolute inset-0"
      style={{ x, rotate, zIndex: top ? 2 : 1 }}
      drag={top ? "x" : false}
      dragSnapToOrigin
      onDragEnd={end}
      initial={{ scale: 0.94, y: 14, opacity: 0 }}
      animate={{ scale: top ? 1 : 0.94, y: top ? 0 : 14, opacity: 1 }}
      exit={{ x: x.get() >= 0 ? 420 : -420, opacity: 0, rotate: x.get() >= 0 ? 18 : -18, transition: { duration: 0.28 } }}
      transition={{ type: "spring", stiffness: 300, damping: 28 }}
    >
      <div className="relative h-full w-full [perspective:1400px]">
        <motion.div className="relative h-full w-full [transform-style:preserve-3d]" animate={{ rotateY: flip ? 180 : 0 }} transition={{ type: "spring", stiffness: 220, damping: 24 }}>
          <div className="absolute inset-0 flex flex-col rounded-[36px] bg-accent p-6 text-on-accent shadow-float [backface-visibility:hidden]">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-semibold">{word.set}</span>
              <IconButton
                icon="bookmark"
                label={saved ? "Remove from saved" : "Save word"}
                aria-pressed={saved}
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(word.id);
                }}
                className={`text-current hover:bg-white/15 ${saved ? "[&_svg]:fill-current" : ""}`}
              />
            </div>
            <button type="button" onClick={() => setFlip(true)} className="flex flex-1 flex-col items-center justify-center gap-2" aria-label={`${word.word}. Show meaning`}>
              <span className="voice text-center text-[clamp(44px,8vw,68px)] leading-none">{word.word}</span>
              <span className="opacity-80">{word.ipa}</span>
            </button>
            <div className="flex items-center justify-between">
              <PlayButton label={`“${word.word}”`} playing={p.playing} onClick={p.toggle} size={48} variant="white" />
              <span className="text-sm font-semibold opacity-80">Tap the word to flip</span>
            </div>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-[36px] bg-white p-7 text-center shadow-float ring-2 ring-accent [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <span className="voice text-[34px] leading-none text-accent-deep">{word.word}</span>
            <span className="text-2xl font-semibold">{word.meaning}</span>
            <span className="text-[17px] text-night/75">“{word.example}”</span>
            {word.elsewhere && <span className="rounded-full bg-accent-tint px-3 py-1 text-sm font-semibold text-accent-deep">Elsewhere: {word.elsewhere}</span>}
            <Button variant="ghost" size="sm" onClick={() => setFlip(false)} icon="replay">
              Flip back
            </Button>
          </div>
        </motion.div>
      </div>
      {top && (
        <>
          <motion.span style={{ opacity: knowO }} className="pointer-events-none absolute top-6 left-6 z-10 -rotate-12 rounded-xl border-4 border-good bg-white px-3 py-1 text-xl font-black text-good">
            KNOW IT
          </motion.span>
          <motion.span style={{ opacity: learnO }} className="pointer-events-none absolute top-6 right-6 z-10 rotate-12 rounded-xl border-4 border-warn bg-white px-3 py-1 text-xl font-black text-warn">
            LEARNING
          </motion.span>
        </>
      )}
    </motion.div>
  );
}

export function Vocabulary() {
  const accent = useAppAccent();
  const content = useContent();
  const all = useMemo(() => content.words.filter((w) => w.accent === accent), [content.words, accent]);
  const sets = ["All", ...Array.from(new Set(all.map((w) => w.set)))];
  const clock = useStopwatch();
  const sent = useRef(false);
  const [set, setSet] = useState("All");
  const deck = all.filter((w) => set === "All" || w.set === set);
  const [idx, setIdx] = useState(0);
  const [know, setKnow] = useState<string[]>([]);
  const [learn, setLearn] = useState<string[]>([]);
  useEffect(() => {
    setIdx(0);
    setKnow([]);
    setLearn([]);
    sent.current = false;
    clock.restart();
  }, [accent, set, clock]);
  const swipe = (k: boolean) => {
    const w = deck[idx];
    if (!w) return;
    (k ? setKnow : setLearn)((l) => [...l, w.id]);
    setIdx((n) => n + 1);
  };
  const done = idx >= deck.length && deck.length > 0;
  // A finished deck is saved once: "know it" marks words learned, "learning" sends them to revision.
  useEffect(() => {
    if (!done || sent.current) return;
    sent.current = true;
    savePractice({
      skill: "vocabulary",
      accent,
      seconds: clock.seconds(),
      results: [...know.map((item) => ({ item, correct: true })), ...learn.map((item) => ({ item, correct: false }))],
      known: know,
    });
  }, [done, know, learn, accent, clock]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (idx >= deck.length) return;
      if (e.key === "ArrowRight") swipe(true);
      if (e.key === "ArrowLeft") swipe(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <PracticeHeader title="Flashcards" sub="Swipe right if you know it, left to keep practising. Arrow keys work too." icon="cards" />
      <div role="group" aria-label="Sets" className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
        {sets.map((x) => (
          <Chip key={x} on={x === set} aria-pressed={x === set} onClick={() => setSet(x)} className="shrink-0">
            {x}
          </Chip>
        ))}
      </div>
      <div className="mx-auto mt-6 flex max-w-[440px] flex-col gap-6">
        <div className="flex items-center gap-3">
          <ProgressBar value={Math.min(idx, deck.length) / Math.max(1, deck.length)} label="Deck progress" />
          <span className="shrink-0 text-sm font-semibold tabular text-mute">
            {Math.min(idx, deck.length)}/{deck.length}
          </span>
        </div>
        <div className="relative h-[440px]">
          {deck.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-[36px] bg-white p-8 text-center text-mute ring-1 ring-night/[0.06]">No words in this set yet.</div>
          ) : done ? (
            <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} className="flex h-full flex-col items-center justify-center gap-4 rounded-[36px] bg-white p-8 text-center ring-1 ring-night/[0.06]">
              <Mascot accent={accent} mood="grin" size={120} bob />
              <p className="display-tight text-[32px]">Deck done</p>
              <p className="text-mute">
                {know.length} you know · {learn.length} still learning
              </p>
              {learn.length > 0 && <p className="text-[14px] text-mute">The ones you&apos;re still learning are in your revision now.</p>}
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  variant="accent"
                  onClick={() => {
                    setIdx(0);
                    setKnow([]);
                    setLearn([]);
                    sent.current = false;
                    clock.restart();
                  }}
                  icon="replay"
                >
                  Go again
                </Button>
                <Button variant="light" onClick={() => setSet(sets[(sets.indexOf(set) + 1) % sets.length])}>
                  Next set
                </Button>
              </div>
            </motion.div>
          ) : (
            <AnimatePresence>
              {deck.slice(idx, idx + 2).reverse().map((w) => (
                <Card key={w.id} word={w} top={w.id === deck[idx].id} onSwipe={swipe} />
              ))}
            </AnimatePresence>
          )}
        </div>
        {!done && (
          <div className="flex items-center justify-center gap-4">
            <Button variant="light" size="lg" onClick={() => swipe(false)} icon="arrowLeft" className="min-w-[150px]">
              Learning
            </Button>
            <Button variant="accent" size="lg" onClick={() => swipe(true)} iconRight="arrowRight" className="min-w-[150px]">
              Know it
            </Button>
          </div>
        )}
        <p className="flex items-center justify-center gap-1.5 text-sm text-mute">
          <Icon name="bookmark" size={14} /> Saved words go to your <Link href="/words" className="font-semibold underline underline-offset-2">word list</Link>.
          <span className="sr-only">{ACCENTS[accent].long} deck.</span>
        </p>
      </div>
    </div>
  );
}
