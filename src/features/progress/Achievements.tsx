"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Mascot } from "@/design/brand";
import { Confetti, Sheet, toast } from "@/design/overlay";
import { Button, Chip, ProgressBar } from "@/design/ui";
import type { Badge } from "@/content/badges";
import { useApi } from "@/lib/api";
import { useAppAccent } from "../app/accent";
import { Loadable } from "../app/Loadable";
import { ProgressHeader } from "./ProgressNav";
import { Medal } from "./widgets";

type Filter = "All" | "Earned" | "In progress";

/** Shares a badge with the system share sheet, or copies a line about it where there isn't one. */
export async function shareBadge(badge: Badge) {
  const text = `I just earned the "${badge.name}" badge on CurryAF: ${badge.how}`;
  const url = window.location.origin;
  try {
    if (navigator.share) {
      await navigator.share({ title: `${badge.name} on CurryAF`, text, url });
      return;
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast("Copied. Paste it wherever you like.", { icon: "share" });
  } catch (e) {
    if ((e as Error).name !== "AbortError") toast("Couldn't share that. Try again.");
  }
}

/** The full-screen moment when a badge is earned. */
export function BadgeCelebration({ badge, open, onClose }: { badge: Badge | null; open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const accent = useAppAccent();
  return (
    <>
      <Confetti fire={open ? 1 : 0} count={90} />
      <Sheet open={open && !!badge} onClose={onClose} title={badge ? `Badge unlocked: ${badge.name}` : "Badge"} hideTitle accent={accent}>
        {badge && (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <div className="relative">
              {!reduce && (
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-[-30%] rounded-full"
                  style={{ background: "conic-gradient(from 0deg, #FFBE0B33, transparent 20%, #7C5CFF33 40%, transparent 60%, #DA322433 80%, transparent)" }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                />
              )}
              <motion.div initial={reduce ? { opacity: 0 } : { scale: 0.2, rotate: -60 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 12 }}>
                <Medal badge={{ ...badge, got: badge.got ?? "Today" }} size={150} />
              </motion.div>
            </div>
            <p className="mt-3 text-[15px] font-semibold text-aura-deep">Badge unlocked</p>
            <p className="display text-[clamp(36px,6vw,48px)]">{badge.name}</p>
            <p className="max-w-[34ch] text-night/75">{badge.how}</p>
            <div className="mt-3 flex w-full flex-col gap-2 sm:flex-row">
              <Button variant="soft" block icon="share" onClick={() => shareBadge(badge)}>
                Share
              </Button>
              <Button variant="primary" block onClick={onClose}>
                Nice
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}

function Detail({ badge, onClose, onReplay }: { badge: Badge | null; onClose: () => void; onReplay: () => void }) {
  const got = !!badge?.got;
  return (
    <Sheet open={!!badge} onClose={onClose} title={badge?.name ?? "Badge"} description={badge?.how}>
      {badge && (
        <div className="flex flex-col items-center gap-4 text-center">
          <Medal badge={badge} size={120} />
          {got ? (
            <>
              <p className="text-[15px] text-mute">Earned {badge.got}</p>
              <Button variant="soft" icon="sparkle" onClick={onReplay}>
                Replay the moment
              </Button>
            </>
          ) : badge.progress ? (
            <div className="w-full">
              <ProgressBar value={badge.progress[0] / badge.progress[1]} color="bg-aura" label={`${badge.name} progress`} />
              <p className="mt-2 text-[15px] font-semibold tabular">
                {badge.progress[0]} of {badge.progress[1]}
              </p>
              <p className="text-[14px] text-mute">
                {badge.progress[1] - badge.progress[0]} to go
              </p>
            </div>
          ) : null}
        </div>
      )}
    </Sheet>
  );
}

export function Achievements() {
  const { data, error, mutate } = useApi<{ badges: Badge[] }>("/api/badges");
  return (
    <Loadable data={data} error={error} retry={() => mutate()}>
      {(d) => <AchievementsPage badges={d.badges} />}
    </Loadable>
  );
}

function AchievementsPage({ badges }: { badges: Badge[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const [open, setOpen] = useState<Badge | null>(null);
  const [party, setParty] = useState<Badge | null>(null);
  const earned = badges.filter((b) => b.got).length;
  const empty = earned === 0;
  const list = badges.filter((b) => (filter === "All" ? true : filter === "Earned" ? b.got : !b.got));
  const closest = badges.filter((b) => !b.got && b.progress).sort((a, b) => b.progress![0] / b.progress![1] - a.progress![0] / a.progress![1])[0];
  const first = empty ? badges.find((b) => b.id === "first-words") : undefined;

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <ProgressHeader title="Achievements" sub={`${earned} of ${badges.length} badges earned. Tap any badge to see how to get it.`} />

      {first && (
        <section aria-labelledby="close-h" className="mt-8 flex flex-col gap-5 rounded-[32px] bg-night p-6 text-white sm:flex-row sm:items-center sm:p-7">
          <Medal badge={first} size={84} locked={false} />
          <div className="flex-1">
            <h2 id="close-h" className="text-[15px] font-semibold text-white/60">
              A good first one
            </h2>
            <p className="display-tight mt-1 text-[clamp(26px,3vw,36px)]">{first.name}</p>
            <p className="text-white/75">{first.how}</p>
          </div>
        </section>
      )}
      {!first && closest && (
        <section aria-labelledby="close-h" className="mt-8 flex flex-col gap-5 rounded-[32px] bg-night p-6 text-white sm:flex-row sm:items-center sm:p-7">
          <Medal badge={closest} size={84} locked={false} />
          <div className="flex-1">
            <h2 id="close-h" className="text-[15px] font-semibold text-white/60">
              Closest to unlocking
            </h2>
            <p className="display-tight mt-1 text-[clamp(26px,3vw,36px)]">{closest.name}</p>
            <p className="text-white/75">{closest.how}</p>
          </div>
          <div className="w-full sm:w-[260px]">
            <ProgressBar value={closest.progress![0] / closest.progress![1]} color="bg-au" track="bg-white/15" label={`${closest.name} progress`} />
            <p className="mt-2 text-[14px] font-semibold tabular text-white/80">
              {closest.progress![0]} of {closest.progress![1]}
            </p>
          </div>
        </section>
      )}

      <div role="group" aria-label="Filter badges" className="mt-8 flex flex-wrap gap-2">
        {(["All", "Earned", "In progress"] as Filter[]).map((f) => (
          <Chip key={f} on={filter === f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f}
          </Chip>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-[32px] bg-white px-6 py-12 text-center ring-1 ring-night/[0.06]">
          <Mascot size={90} mood="calm" />
          <p className="text-lg font-semibold">No badges here yet</p>
          <p className="max-w-[40ch] text-mute">Your first one comes with your first finished lesson.</p>
        </div>
      ) : (
        <motion.ul layout className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {list.map((b) => (
            <motion.li layout key={b.id}>
              <button type="button" onClick={() => setOpen(b)} className="group flex h-full w-full flex-col items-center gap-3 rounded-[28px] bg-white p-5 text-center ring-1 ring-night/[0.06] transition hover:-translate-y-1 hover:shadow-lift">
                <span className="transition group-hover:rotate-[-6deg] group-hover:scale-105">
                  <Medal badge={b} size={76} />
                </span>
                <span className={`font-semibold leading-tight ${b.got ? "" : "text-night/60"}`}>{b.name}</span>
                {b.got ? (
                  <span className="text-[13px] text-mute">{b.got}</span>
                ) : b.progress ? (
                  <span className="w-full">
                    <ProgressBar value={b.progress[0] / b.progress[1]} height={6} color="bg-aura" label={`${b.name} progress`} />
                    <span className="mt-1.5 block text-[13px] text-mute tabular">
                      {b.progress[0]}/{b.progress[1]}
                    </span>
                  </span>
                ) : (
                  <span className="text-[13px] text-mute">Locked</span>
                )}
              </button>
            </motion.li>
          ))}
        </motion.ul>
      )}

      <Detail
        badge={open}
        onClose={() => setOpen(null)}
        onReplay={() => {
          const b = open;
          setOpen(null);
          window.setTimeout(() => setParty(b), 250);
        }}
      />
      <BadgeCelebration badge={party} open={!!party} onClose={() => setParty(null)} />
    </div>
  );
}
