"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge, LogoMark, Mascot } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Confetti } from "@/design/overlay";
import { Scene } from "@/design/scenes";
import { Button, Field, IconButton, ProgressBar } from "@/design/ui";
import { LEVEL_START, STAGES, UNIT_SEEDS } from "@/content/curriculum";
import { KineticText } from "@/design/kinetic";
import { toast } from "@/design/overlay";
import { api, errorText, refreshAll } from "@/lib/api";
import { useMe } from "@/lib/session";
import type { AccentPageData, Me } from "@/lib/types";

export type Goal = "confidence" | "pronunciation" | "natives" | "abroad" | "work" | "travel" | "everyday" | "fun";
export type Level = "beginner" | "elementary" | "intermediate" | "upper" | "advanced" | "unsure";

export const GOALS: { id: Goal; label: string; aim: string; icon: IconName }[] = [
  { id: "confidence", label: "Speak with confidence", aim: "speaking with confidence", icon: "mic" },
  { id: "pronunciation", label: "Improve my pronunciation", aim: "your pronunciation", icon: "wave" },
  { id: "natives", label: "Understand native speakers", aim: "understanding native speakers", icon: "headphones" },
  { id: "abroad", label: "Study abroad", aim: "studying abroad", icon: "book" },
  { id: "work", label: "Work and interviews", aim: "work and interviews", icon: "target" },
  { id: "travel", label: "Travel", aim: "travel", icon: "globe" },
  { id: "everyday", label: "Everyday conversations", aim: "everyday conversations", icon: "chat" },
  { id: "fun", label: "Just for fun", aim: "having fun with English", icon: "heart" },
];

export const LEVELS: { id: Level; label: string; desc: string; bars: number; stage: number }[] = [
  { id: "beginner", label: "Beginner", desc: "I know a few words and phrases.", bars: 1, stage: 0 },
  { id: "elementary", label: "Elementary", desc: "I can handle simple, slow chats.", bars: 2, stage: 1 },
  { id: "intermediate", label: "Intermediate", desc: "I get by in most everyday situations.", bars: 3, stage: 2 },
  { id: "upper", label: "Upper intermediate", desc: "I'm comfortable but want to sound natural.", bars: 4, stage: 3 },
  { id: "advanced", label: "Advanced", desc: "I'm fluent and want the local touch.", bars: 5, stage: 4 },
  { id: "unsure", label: "Not sure", desc: "Start at the beginning. Lessons you find easy go quickly.", bars: 0, stage: 0 },
];

export const MINUTES: { m: 5 | 10 | 15 | 30; label: string; desc: string }[] = [
  { m: 5, label: "Casual", desc: "A word, a phrase, done." },
  { m: 10, label: "Regular", desc: "The sweet spot for most people." },
  { m: 15, label: "Serious", desc: "A full lesson plus practice." },
  { m: 30, label: "Intense", desc: "Big progress, fast." },
];

const STEP_TITLES = ["Choose your English", "What's your goal?", "How's your English now?", "How much time a day?", "Your journey"];

function Option({ on, onClick, children, className = "" }: { on: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={`relative flex items-center gap-4 rounded-[24px] p-4 text-left transition-[transform,box-shadow,background-color] duration-150 active:scale-[0.985] ${on ? "bg-night text-white shadow-[0_4px_0_0_var(--primary-ledge)]" : "bg-white ring-2 ring-inset ring-night/10 hover:ring-night/25"} ${className}`}
    >
      {children}
      {on && (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="ml-auto inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-night">
          <Icon name="check" size={16} />
        </motion.span>
      )}
    </button>
  );
}

/* ── Step 5: the journey reveal ────────────────────────────────────────── */

function Journey({ accent, start, all }: { accent: AccentId; start: number; all: boolean }) {
  const reduce = useReducedMotion();
  const pts = [
    [70, 290],
    [225, 195],
    [385, 250],
    [540, 150],
    [660, 80],
  ];
  const d = "M70 290 C 130 290, 165 195, 225 195 S 330 255, 385 250 S 480 150, 540 150 S 620 80, 660 80";
  // Label placement per stop: below, above, below, to the right, above.
  const lab = (x: number, y: number, i: number) => (i === 3 ? { x: x + 42, y: y + 6, a: "start" as const } : { x, y: y + (i % 2 || i === 4 ? -46 : 58), a: "middle" as const });
  const dur = reduce ? 0 : 1.6;
  return (
    <div className="relative">
      <svg viewBox="0 0 760 360" className="w-full" role="img" aria-label={`Your path: five stages from ${STAGES[0].name} to ${STAGES[4].name}. You start at ${STAGES[start].name}.`}>
        <path d={d} fill="none" stroke="var(--accent-soft)" strokeWidth="22" strokeLinecap="round" />
        <motion.path d={d} fill="none" stroke="var(--accent)" strokeWidth="22" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }} />
        <path d={d} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="2 14" strokeLinecap="round" opacity=".8" />
        {pts.map(([x, y], i) => (
          <motion.g key={i} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: reduce ? 0 : 0.25 + i * 0.28, type: "spring", stiffness: 420, damping: 18 }} style={{ transformOrigin: `${x}px ${y}px` }}>
            <circle cx={x} cy={y} r={i === start ? 30 : 24} fill={i === start ? "var(--accent)" : "#fff"} stroke="#17132B" strokeWidth="4" />
            <text x={x} y={y + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill={i === start ? "var(--on-accent)" : "#17132B"} fontFamily="var(--font-lexend)">
              {STAGES[i].cefr}
            </text>
            <text x={lab(x, y, i).x} y={lab(x, y, i).y} textAnchor={lab(x, y, i).a} fontSize="18" fontWeight="600" fill="#17132B" fontFamily="var(--font-lexend)">
              {STAGES[i].name}
            </text>
          </motion.g>
        ))}
      </svg>
      <motion.div
        className="pointer-events-none absolute"
        style={{ left: `${(pts[start][0] / 760) * 100}%`, top: `${(pts[start][1] / 360) * 100}%` }}
        initial={{ opacity: 0, y: -60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: reduce ? 0 : 1.7, type: "spring", stiffness: 300, damping: 14 }}
      >
        <div className="-translate-x-1/2 -translate-y-[118%]">
          {all ? (
            <div className="flex -space-x-5">
              {ACCENT_ORDER.map((id) => (
                <Mascot key={id} accent={id} mood="grin" size={64} />
              ))}
            </div>
          ) : (
            <Mascot accent={accent} mood="grin" size={84} />
          )}
        </div>
      </motion.div>
    </div>
  );
}

/* ── Flow ──────────────────────────────────────────────────────────────── */

export function Onboarding({ initial }: { initial: AccentId | null }) {
  const { signedIn, mutate } = useMe();
  const router = useRouter();
  const needsName = !!signedIn && !signedIn.user.name;
  const first = signedIn?.user.name.trim().split(/\s+/)[0] ?? "";
  const [name, setName] = useState("");
  const [nameErr, setNameErr] = useState("");
  const [busy, setBusy] = useState(false);
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [accent, setAccent] = useState<AccentId | "all" | null>(initial);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [minutes, setMinutes] = useState<5 | 10 | 15 | 30 | null>(null);
  const [fire, setFire] = useState(0);

  useEffect(() => {
    if (step === 4) {
      const t = setTimeout(() => setFire((f) => f + 1), reduce ? 0 : 2000);
      return () => clearTimeout(t);
    }
  }, [step, reduce]);

  const can = [accent, goal, level, minutes, true][step] != null;
  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
  };
  const ink: AccentId | "all" = accent ?? "all";
  const main: AccentId = accent && accent !== "all" ? accent : "uk";
  const lv = LEVELS.find((l) => l.id === level) ?? LEVELS[0];
  const startUnit = UNIT_SEEDS[main][LEVEL_START[lv.id] ?? 0] ?? UNIT_SEEDS[main][0];

  /** Saves the answers (creating the learner the first time), then opens the first lesson or home. */
  const finish = async (to: "lesson" | "home", skip = false) => {
    if (busy) return;
    if (!skip && needsName && !name.trim()) {
      setNameErr("Tell us what to call you.");
      return;
    }
    setBusy(true);
    try {
      const next = await api<Me>("/api/onboarding", {
        body: {
          name: name.trim() || undefined,
          accent: main,
          exploreAll: accent === "all",
          goal: goal ?? "everyday",
          level: level ?? "unsure",
          minutes: minutes ?? 10,
        },
      });
      await mutate(next, { revalidate: false });
      refreshAll("/api/");
      if (to === "lesson") {
        const j = await api<AccentPageData>(`/api/journey/${main}`).catch(() => null);
        router.push(j?.journey.current ? `/play/${j.journey.current.id}` : "/home");
      } else router.push("/home");
    } catch (e) {
      toast(errorText(e));
      setBusy(false);
    }
  };

  return (
    <div data-accent={ink} className="relative flex min-h-dvh flex-col bg-accent-tint transition-colors duration-700">
      <Confetti fire={fire} />
      <header className="shell flex items-center gap-4 pt-5">
        {step > 0 ? <IconButton icon="arrowLeft" label="Back" onClick={() => go(step - 1)} /> : <LogoMark size={36} />}
        <ProgressBar value={(step + 1) / 5} color={ink === "all" ? "bg-night" : "bg-accent"} label={`Step ${step + 1} of 5`} />
        <span className="shrink-0 text-sm font-semibold text-mute tabular">{step + 1}/5</span>
      </header>

      <main id="main" className="shell flex flex-1 flex-col pt-8 pb-32 sm:pt-12">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.section
            key={step}
            aria-labelledby={`ob-${step}`}
            custom={dir}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 48 * dir }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -48 * dir }}
            transition={{ type: "spring", stiffness: 340, damping: 34 }}
            className="flex flex-col"
          >
            <KineticText
              as="h1"
              id={`ob-${step}`}
              trigger="mount"
              pace="title"
              text={step === 4 ? (first ? `Here's your path, ${first}` : "Here's your path") : STEP_TITLES[step]}
              className="display-tight text-[clamp(34px,5vw,60px)]"
            />

            {step === 0 && (
              <>
                <p className="mt-3 max-w-[52ch] text-[17px] text-night/75">The one you want to sound like. You can add the others any time.</p>
                <div role="radiogroup" aria-labelledby="ob-0" className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {ACCENT_ORDER.map((id) => {
                    const on = accent === id;
                    const A = ACCENTS[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        data-accent={id}
                        onClick={() => setAccent(id)}
                        className={`group relative flex overflow-hidden rounded-[28px] text-left transition-[transform,box-shadow] duration-200 md:flex-col ${on ? "-translate-y-1 bg-accent text-on-accent shadow-[0_6px_0_0_var(--accent-deep)]" : "bg-white ring-2 ring-inset ring-night/10 hover:-translate-y-0.5 hover:ring-night/25"}`}
                      >
                        <div className="relative aspect-[4/3] w-[38%] shrink-0 overflow-hidden md:w-full">
                          <Scene id={id} />
                          <AnimatePresence>
                            {on && (
                              <motion.div className="absolute bottom-1 left-2" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 20 }}>
                                <Mascot accent={id} mood="grin" size={76} />
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                        <div className="flex flex-1 flex-col justify-center gap-1 p-4 md:p-5">
                          <span className={`voice leading-tight ${id === "us" ? "text-[30px]" : id === "au" ? "text-[22px]" : "text-[27px]"}`}>{A.long}</span>
                          <span className={`text-sm ${on ? "opacity-85" : "text-mute"}`}>{A.mood}</span>
                        </div>
                        {on && (
                          <span className="absolute top-3 right-3 inline-flex size-8 items-center justify-center rounded-full bg-white text-night">
                            <Icon name="check" size={18} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <Option on={accent === "all"} onClick={() => setAccent("all")} className="mt-4">
                  <span className="flex -space-x-2">
                    {ACCENT_ORDER.map((id) => (
                      <AccentBadge key={id} id={id} size={34} ring />
                    ))}
                  </span>
                  <span>
                    <span className="block font-semibold">Explore all three</span>
                    <span className="block text-sm opacity-70">Start with a mix and decide later.</span>
                  </span>
                </Option>
              </>
            )}

            {step === 1 && (
              <>
                <p className="mt-3 text-[17px] text-night/75">Pick the one that matters most. We&apos;ll shape your lessons around it.</p>
                <div role="radiogroup" aria-labelledby="ob-1" className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {GOALS.map((g) => (
                    <Option key={g.id} on={goal === g.id} onClick={() => setGoal(g.id)}>
                      <span className={`inline-flex size-11 shrink-0 items-center justify-center rounded-2xl ${goal === g.id ? "bg-white/15" : "bg-accent-tint text-accent-deep"}`}>
                        <Icon name={g.icon} size={22} />
                      </span>
                      <span className="text-[16px] font-semibold">{g.label}</span>
                    </Option>
                  ))}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <p className="mt-3 text-[17px] text-night/75">Be honest, there&apos;s no test. You can change this later.</p>
                <div role="radiogroup" aria-labelledby="ob-2" className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {LEVELS.map((l) => (
                    <Option key={l.id} on={level === l.id} onClick={() => setLevel(l.id)}>
                      <span className="flex h-9 w-11 shrink-0 items-end gap-[3px]" aria-hidden="true">
                        {l.bars === 0 ? (
                          <span className="flex size-9 items-center justify-center rounded-full bg-current/10 text-lg font-bold">?</span>
                        ) : (
                          [1, 2, 3, 4, 5].map((b) => <span key={b} className={`w-[6px] rounded-full ${b <= l.bars ? "bg-current" : "bg-current/15"}`} style={{ height: `${b * 20}%` }} />)
                        )}
                      </span>
                      <span>
                        <span className="block text-[16px] font-semibold">{l.label}</span>
                        <span className="block text-sm opacity-70">{l.desc}</span>
                      </span>
                    </Option>
                  ))}
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <p className="mt-3 text-[17px] text-night/75">Little and often beats long and rare. You can change it any time.</p>
                <div role="radiogroup" aria-labelledby="ob-3" className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
                  {MINUTES.map((o) => {
                    const on = minutes === o.m;
                    return (
                      <button
                        key={o.m}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setMinutes(o.m)}
                        className={`flex flex-col items-start gap-2 rounded-[28px] p-5 text-left transition duration-150 active:scale-[0.98] ${on ? "bg-night text-white shadow-[0_4px_0_0_var(--primary-ledge)]" : "bg-white ring-2 ring-inset ring-night/10 hover:ring-night/25"}`}
                      >
                        <span className="display text-[56px] leading-none tabular">{o.m}</span>
                        <span className="text-sm font-semibold opacity-70">minutes a day</span>
                        <span className="mt-2 text-[17px] font-semibold">{o.label}</span>
                        <span className="text-sm opacity-70">{o.desc}</span>
                      </button>
                    );
                  })}
                </div>
                {minutes && (
                  <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 text-[17px]" aria-live="polite">
                    That&apos;s about <span className="font-semibold">{Math.round((minutes * 7) / 5)} lessons a week</span>, or{" "}
                    <span className="font-semibold">{Math.round((minutes * 365) / 60)} hours a year</span> of speaking practice.
                  </motion.p>
                )}
              </>
            )}

            {step === 4 && (
              <>
                <p className="mt-3 max-w-[56ch] text-[17px] text-night/75">
                  {accent === "all" ? "A mix of all three accents" : ACCENTS[main].long}, {minutes} minutes a day, built around{" "}
                  {GOALS.find((g) => g.id === goal)?.aim}. {level === "unsure" ? "You start at the beginning and can move through quickly." : `You start at ${STAGES[lv.stage].name}.`}
                </p>
                <div className="mt-6 rounded-[32px] bg-white p-3 sm:p-6">
                  <Journey accent={main} start={lv.stage} all={accent === "all"} />
                </div>
                {needsName && (
                  <div className="mt-6 max-w-[420px]">
                    <Field
                      label="What should we call you?"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setNameErr("");
                      }}
                      error={nameErr}
                      maxLength={40}
                      autoComplete="given-name"
                      hint="Shown in leagues. You can change it later."
                    />
                  </div>
                )}
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    ["First unit", startUnit.title, "book"],
                    ["Daily goal", `${minutes} minutes`, "clock"],
                    ["Reminder", "7:30pm, change any time", "bell"],
                  ].map(([k, v, i]) => (
                    <div key={k} className="flex items-center gap-3 rounded-[20px] bg-white/70 p-4">
                      <Icon name={i as IconName} size={20} className="text-mute" />
                      <div>
                        <p className="text-[13px] font-semibold text-mute">{k}</p>
                        <p className="font-semibold">{v}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.section>
        </AnimatePresence>
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-10 border-t border-night/[0.06] bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="shell flex items-center justify-between gap-4 py-4">
          {step < 4 ? (
            <>
              <button type="button" onClick={() => finish("home", true)} disabled={busy} className="min-h-11 text-[15px] font-semibold text-mute underline-offset-4 hover:underline">
                Skip for now
              </button>
              <Button size="lg" disabled={!can} onClick={() => go(step + 1)} iconRight="arrowRight">
                {step === 3 ? "Build my path" : "Continue"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="lg" onClick={() => finish("home")} disabled={busy}>
                Go to home
              </Button>
              <Button size="lg" variant={accent === "all" ? "primary" : "accent"} onClick={() => finish("lesson")} icon="play" disabled={busy}>
                {busy ? "Setting up…" : "Start first lesson"}
              </Button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
