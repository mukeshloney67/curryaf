"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Fragment, useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentMark, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { ButtonLink, Chip } from "@/design/ui";
import { LEAGUES } from "@/content/curriculum";
import { useApi } from "@/lib/api";
import { useLearner } from "@/lib/session";
import type { LeagueData } from "@/lib/types";
import { Loadable } from "../app/Loadable";
import { ProgressHeader } from "./ProgressNav";

type Row = LeagueData["rows"][number];

function timeLeft(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  const days = Math.floor(ms / 86_400_000);
  if (days >= 1) return `${days} ${days === 1 ? "day" : "days"} left`;
  const hours = Math.max(1, Math.ceil(ms / 3_600_000));
  return `${hours} ${hours === 1 ? "hour" : "hours"} left`;
}

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

function Ladder({ current: CURRENT }: { current: number }) {
  return (
    <ol className="flex items-end gap-1.5 sm:gap-2" aria-label="Leagues, lowest to highest">
      {LEAGUES.map((l, i) => {
        const on = i === CURRENT;
        const past = i < CURRENT;
        return (
          <li key={l} className="flex flex-1 flex-col items-center gap-2" aria-current={on ? "step" : undefined}>
            <span
              className={`flex w-full items-end justify-center rounded-t-[14px] pb-2 ${on ? "bg-au text-night" : past ? "bg-white/25 text-white" : "bg-white/10 text-white/50"}`}
              style={{ height: 34 + i * 16 }}
            >
              {i > CURRENT ? <Icon name="lock" size={15} /> : <Icon name="trophy" size={on ? 20 : 15} />}
            </span>
            <span className={`text-center text-[12px] leading-tight font-semibold ${on ? "text-white" : "text-white/55"}`}>{l}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Podium({ rows }: { rows: Row[] }) {
  const reduce = useReducedMotion();
  const order = [1, 0, 2];
  const heights = [120, 156, 96];
  return (
    <div className="flex items-end justify-center gap-2 sm:gap-4" aria-hidden="true">
      {order.map((idx, k) => {
        const p = rows[idx];
        if (!p) return <span key={k} className="w-[30%] max-w-[150px]" />;
        return (
          <div key={`${p.rank}-${p.handle}`} className="flex w-[30%] max-w-[150px] flex-col items-center">
            <motion.span
              className="mb-2 flex size-14 items-center justify-center rounded-full text-xl font-bold text-white ring-4 ring-paper sm:size-16"
              style={{ background: p.color }}
              initial={reduce ? false : { y: -40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.25 + k * 0.12 }}
            >
              {p.name[0]}
            </motion.span>
            <span className="truncate text-[15px] font-semibold">{p.name}</span>
            <span className="mb-2 text-[13px] text-mute tabular">{p.aura.toLocaleString("en-GB")}</span>
            <motion.span
              className={`flex w-full items-start justify-center rounded-t-[18px] pt-3 ${idx === 0 ? "bg-au text-night" : "bg-night text-white"}`}
              initial={reduce ? false : { height: 0 }}
              animate={{ height: heights[k] }}
              transition={{ type: "spring", stiffness: 120, damping: 18, delay: k * 0.1 }}
            >
              <span className="display-tight text-[32px]">{p.rank}</span>
            </motion.span>
          </div>
        );
      })}
    </div>
  );
}

function LeaguePage({ d }: { d: LeagueData }) {
  const { learner } = useLearner();
  const hidden = learner.prefs.leaderboard === false;
  const empty = !d.joined;
  const [filter, setFilter] = useState<AccentId | "all">("all");
  const CURRENT = d.tier;
  const UP = d.promote;
  // Nobody drops from a small group; the server only moves the bottom two when there are 8 or more.
  const DOWN = d.size >= 8 ? d.demote : 0;
  const base: Row[] = d.rows;
  const rows = base.filter((p) => filter === "all" || p.accent === filter);
  const me = base.find((p) => p.you);
  const above = me ? base[base.indexOf(me) - 1] : null;
  const third = base[UP - 1];
  const toPodium = me && third && me.rank > UP ? third.aura - me.aura + 1 : 0;
  const top = CURRENT === LEAGUES.length - 1;

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <ProgressHeader title="League" sub="Up to twenty learners, one week. Earn Aura in any accent. The top three move up when the week ends on Sunday at midnight IST." />

      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="flex flex-col gap-5">
          <section aria-labelledby="league-h" className="rounded-[32px] bg-night p-6 text-white sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="league-h" className="display-tight text-[clamp(28px,3vw,38px)]">
                  {LEAGUES[CURRENT]} league
                </h2>
                <p className="mt-1 text-white/70">
                  Ends Sunday at midnight IST · {timeLeft(d.endsAt)}
                </p>
              </div>
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-au text-night">
                <Icon name="trophy" size={24} />
              </span>
            </div>
            <div className="mt-6">
              <Ladder current={CURRENT} />
            </div>
          </section>

          {empty ? (
            <section className="flex items-center gap-4 rounded-[28px] bg-aura-tint p-5">
              <Mascot size={70} mood="smile" />
              <div className="flex-1">
                <p className="font-semibold text-aura-deep">You&apos;ll join this week&apos;s league when you earn Aura</p>
                <p className="text-[15px] text-aura-deep/80">Finish a lesson or a daily challenge and you&apos;re in. You start in {d.tierName}.</p>
              </div>
            </section>
          ) : hidden ? (
            <section className="flex flex-col gap-3 rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06] sm:flex-row sm:items-center">
              <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-mist">
                <Icon name="eyeOff" size={22} />
              </span>
              <div className="flex-1">
                <p className="font-semibold">You&apos;re hidden from the league</p>
                <p className="text-[15px] text-mute">You still earn Aura and move up; other learners just can&apos;t see you.</p>
              </div>
              <ButtonLink href="/settings#privacy" variant="soft" size="sm">
                Change
              </ButtonLink>
            </section>
          ) : (
            me && (
              <section className="rounded-[28px] bg-aura-tint p-5" aria-label="Your position">
                <p className="text-[15px] font-semibold text-aura-deep">
                  You&apos;re {ordinal(me.rank)} with {me.aura.toLocaleString("en-GB")} Aura this week
                </p>
                <p className="mt-1 text-aura-deep/80">
                  {me.rank <= UP
                    ? top
                      ? "You're in the top league. Stay in the top three to hold your spot."
                      : "You're in the promotion zone. Stay there until Sunday night to move up."
                    : toPodium > 0 && above
                      ? `${toPodium} Aura to the promotion zone. A new lesson is worth 20 to 60. Pass ${above.name} to get closer.`
                      : "Earn Aura in any accent to climb."}
                </p>
                <ButtonLink href="/home" variant="primary" size="sm" icon="play" className="mt-4">
                  Do a lesson
                </ButtonLink>
              </section>
            )
          )}

          {base.length >= 3 && (
            <div className="hidden pt-4 lg:block">
              <Podium rows={base} />
            </div>
          )}
        </div>

        <section aria-labelledby="table-h" className="rounded-[32px] bg-white p-4 ring-1 ring-night/[0.06] sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
            <h2 id="table-h" className="text-lg font-semibold">
              This week
            </h2>
            <div role="group" aria-label="Filter by accent" className="flex flex-wrap gap-1.5">
              <Chip on={filter === "all"} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                All
              </Chip>
              {ACCENT_ORDER.map((id) => (
                <Chip key={id} on={filter === id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                  {ACCENTS[id].name}
                </Chip>
              ))}
            </div>
          </div>
          {empty && <p className="rounded-2xl bg-paper p-4 text-mute">Your group appears here once you&apos;ve earned Aura this week.</p>}
          {!empty && rows.length === 0 && <p className="rounded-2xl bg-paper p-4 text-mute">Nobody in your group is learning this accent right now.</p>}
          <ol className="flex flex-col">
            {rows.map((p, i) => {
              const size = d.size;
              const showUp = filter === "all" && !top && p.rank === UP + 1;
              const showDown = filter === "all" && DOWN > 0 && p.rank === size - DOWN + 1;
              return (
                <Fragment key={`${p.rank}-${p.handle}`}>
                  {showUp && (
                    <li aria-hidden="true" className="my-1 flex items-center gap-2 px-2 text-[12px] font-semibold text-good">
                      <Icon name="chevronUp" size={14} stroke={3} /> Promotion zone
                      <span className="h-px flex-1 bg-good/40" />
                    </li>
                  )}
                  {showDown && (
                    <li aria-hidden="true" className="my-1 flex items-center gap-2 px-2 text-[12px] font-semibold text-bad">
                      <Icon name="chevronDown" size={14} stroke={3} /> Drop zone
                      <span className="h-px flex-1 bg-bad/40" />
                    </li>
                  )}
                  <motion.li
                    layout
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className={`flex items-center gap-3 rounded-2xl px-2.5 py-2.5 ${p.you ? "bg-aura-tint ring-2 ring-aura" : ""}`}
                    aria-label={`${p.rank}. ${p.you ? "You" : p.name}, ${p.aura} Aura${!top && p.rank <= UP ? ", promotion zone" : DOWN && p.rank > size - DOWN ? ", drop zone" : ""}`}
                  >
                    <span className={`w-6 text-center font-bold tabular ${!top && p.rank <= UP ? "text-good" : DOWN && p.rank > size - DOWN ? "text-bad" : "text-faint"}`}>{p.rank}</span>
                    <span className="flex size-10 items-center justify-center rounded-full font-bold text-white" style={{ background: p.color }} aria-hidden="true">
                      {p.name[0]}
                    </span>
                    <span className="flex-1 truncate font-semibold">
                      {p.name}
                      {p.you && <span className="ml-2 text-[13px] text-aura-deep">You</span>}
                    </span>
                    <span className="text-faint" title={ACCENTS[p.accent].long}>
                      <AccentMark id={p.accent} size={18} />
                    </span>
                    <span className="w-16 text-right font-semibold tabular">{p.aura.toLocaleString("en-GB")}</span>
                  </motion.li>
                </Fragment>
              );
            })}
          </ol>
          <p className="mt-4 px-1 text-[13px] text-mute">
            {d.size > base.length ? `${d.size - base.length} ${d.size - base.length === 1 ? "learner has" : "learners have"} chosen not to be shown. ` : ""}
            You can hide yourself from leagues in{" "}
            <Link href="/settings#privacy" className="font-semibold underline underline-offset-2">
              settings
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}

export function Leaderboard() {
  const { data, error, mutate } = useApi<LeagueData>("/api/league");
  return (
    <Loadable data={data} error={error} retry={() => mutate()}>
      {(d) => <LeaguePage d={d} />}
    </Loadable>
  );
}
