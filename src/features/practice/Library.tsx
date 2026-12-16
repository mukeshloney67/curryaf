"use client";

import Link from "next/link";
import { useState } from "react";
import { ACCENTS } from "@/design/accents";
import { Icon, type IconName } from "@/design/icons";
import { Chip, ProgressBar } from "@/design/ui";
import { useApi } from "@/lib/api";
import { useContent } from "@/lib/session";
import type { Content, PracticeData } from "@/lib/types";
import { useAppAccent } from "../app/accent";
import { AccentPick } from "./common";
import { KineticText } from "@/design/kinetic";

type Mode = { href: string; title: string; body: string; icon: IconName; count: (a: string, c: Content) => string; skill: keyof PracticeData["skills"]; group: "Speak" | "Listen" | "Words" };

const MODES: Mode[] = [
  { href: "/practice/speaking", title: "Speaking", body: "Say real phrases and see which words landed.", icon: "mic", count: (a, c) => `${c.phrases.filter((e) => e.accent === a).length} phrases`, skill: "Speaking", group: "Speak" },
  { href: "/practice/pronunciation", title: "Pronunciation", body: "Stress, vowels and tricky sounds, compared across accents.", icon: "wave", count: (_a, c) => `${c.sounds.length} sounds`, skill: "Pronunciation", group: "Speak" },
  { href: "/practice/conversation", title: "Conversations", body: "Role-play cafés, interviews and small talk.", icon: "chat", count: (a, c) => `${c.scenarios.filter((s) => s.accent === a).length} scenarios`, skill: "Speaking", group: "Speak" },
  { href: "/practice/listening", title: "Listening", body: "Real-life clips with speed control and transcripts.", icon: "headphones", count: (a, c) => `${c.clips.filter((x) => x.accent === a).length} clips`, skill: "Listening", group: "Listen" },
  { href: "/practice/vocabulary", title: "Flashcards", body: "Swipe through words with audio and examples.", icon: "cards", count: (a, c) => `${c.words.filter((w) => w.accent === a).length} words`, skill: "Vocabulary", group: "Words" },
  { href: "/practice/slang", title: "Slang & expressions", body: "What it means, how casual it is, when not to use it.", icon: "quote", count: (a, c) => `${c.phrases.filter((e) => e.accent === a).length} expressions`, skill: "Slang", group: "Words" },
  { href: "/practice/grammar", title: "Grammar", body: "Quick patterns, including where accents differ.", icon: "book", count: (_a, c) => `${c.grammar.length} patterns`, skill: "Grammar", group: "Words" },
];

export function Library() {
  const accent = useAppAccent();
  const content = useContent();
  const { data } = useApi<PracticeData>("/api/practice");
  const [group, setGroup] = useState<"All" | Mode["group"]>("All");
  const list = MODES.filter((m) => group === "All" || m.group === group);
  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <KineticText as="h1" trigger="mount" pace="title" text="Practice" className="display text-[clamp(36px,8.5vw,80px)]" />
          <p className="mt-3 max-w-[52ch] text-[17px] text-night/75">Pick a skill and go. Everything here is in {ACCENTS[accent].long}; switch accent any time.</p>
        </div>
        <AccentPick value={accent} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link href="/challenges" className="group relative flex items-center gap-5 overflow-hidden rounded-[32px] bg-night p-6 text-white sm:p-7">
          <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-[22px] bg-au text-night">
            <Icon name="target" size={30} />
          </span>
          <span className="flex-1">
            <span className="block text-xl font-semibold">Daily challenges</span>
            <span className="block text-white/70">Four quick tasks, new every day.{data ? ` ${data.challengesDone} of 4 done.` : ""}</span>
          </span>
          <Icon name="arrowRight" size={22} className="transition group-hover:translate-x-1" />
        </Link>
        <Link href="/revision" className="group flex items-center gap-5 rounded-[32px] bg-aura-tint p-6 sm:p-7">
          <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-[22px] bg-aura text-white">
            <Icon name="refresh" size={30} />
          </span>
          <span className="flex-1">
            <span className="block text-xl font-semibold text-aura-deep">Personal revision</span>
            <span className="block text-aura-deep/80">
              {!data ? "Words and sounds you found tricky." : data.due ? `${data.due} ${data.due === 1 ? "thing" : "things"} to revise today.` : "Nothing due. It builds up as you practise."}
            </span>
          </span>
          <Icon name="arrowRight" size={22} className="text-aura-deep transition group-hover:translate-x-1" />
        </Link>
      </div>

      <div className="mt-10 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter by skill" className="flex flex-wrap gap-2">
          {(["All", "Speak", "Listen", "Words"] as const).map((g) => (
            <Chip key={g} on={group === g} aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g}
            </Chip>
          ))}
        </div>
        {data?.conversationsLeft != null && (
          <p className="text-sm font-semibold text-mute">
            {data.conversationsLeft} of 3 free conversations left today
          </p>
        )}
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((m) => {
          const acc = data?.skills[m.skill] ?? null;
          return (
            <li key={m.href}>
              <Link href={m.href} className="group flex h-full flex-col gap-4 rounded-[28px] bg-white p-6 ring-1 ring-night/[0.06] transition hover:-translate-y-1 hover:shadow-lift">
                <div className="flex items-start justify-between">
                  <span className="inline-flex size-14 items-center justify-center rounded-[20px] bg-accent-tint text-accent-deep transition group-hover:bg-accent group-hover:text-on-accent">
                    <Icon name={m.icon} size={26} />
                  </span>
                  <span className="text-sm font-semibold text-mute">{m.count(accent, content)}</span>
                </div>
                <div>
                  <h2 className="text-xl font-semibold">{m.title}</h2>
                  <p className="mt-1 text-[15px] text-mute">{m.body}</p>
                </div>
                <div className="mt-auto flex items-center gap-3 text-sm font-semibold text-mute">
                  <ProgressBar value={acc ?? 0} height={6} label={`${m.title} accuracy`} />
                  <span className="shrink-0 tabular">{acc === null ? "New" : `${Math.round(acc * 100)}%`}</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
