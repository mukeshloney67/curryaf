"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Fragment, useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentMark, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { ButtonLink, Chip } from "@/design/ui";
import { LEADERBOARD, LEAGUES } from "@/mock/learning";
import { useProto } from "@/prototype/store";
import { ProgressHeader } from "./ProgressNav";

const CURRENT = 2; // Smooth Talker
const UP = 3;
const DOWN = 2;

function Ladder() {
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

function Podium({ rows }: { rows: typeof LEADERBOARD }) {
  const reduce = useReducedMotion();
  const order = [1, 0, 2];
  const heights = [120, 156, 96];
  return (
    <div className="flex items-end justify-center gap-2 sm:gap-4" aria-hidden="true">
      {order.map((idx, k) => {
        const p = rows[idx];
        if (!p) return <span key={k} className="w-[30%] max-w-[150px]" />;
        return (
          <div key={p.name} className="flex w-[30%] max-w-[150px] flex-col items-center">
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
              <span className="display-tight text-[32px]">{idx + 1}</span>
            </motion.span>
          </div>
        );
      })}
    </div>
  );
}

export function Leaderboard() {
  const s = useProto();
  const empty = s.fresh || s.sim.empty;
  const hidden = !s.prefs.leaderboard;
  const [filter, setFilter] = useState<AccentId | "all">("all");
  const base = LEADERBOARD.filter((p) => !(p.you && (empty || hidden)));
  const rows = base.map((p, i) => ({ ...p, rank: i + 1 })).filter((p) => filter === "all" || p.accent === filter);
  const me = base.find((p) => p.you);
  const above = me ? base[base.indexOf(me) - 1] : null;
  const toPodium = me ? base[2].aura - me.aura : 0;

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <ProgressHeader title="League" sub="Ten learners, one week. Earn aura in any accent. The top three move up on Sunday night." />

      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="flex flex-col gap-5">
          <section aria-labelledby="league-h" className="rounded-[32px] bg-night p-6 text-white sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="league-h" className="display-tight text-[clamp(28px,3vw,38px)]">
                  {LEAGUES[CURRENT]} league
                </h2>
                <p className="mt-1 text-white/70">Ends Sunday at midnight · 3 days left</p>
              </div>
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-au text-night">
                <Icon name="trophy" size={24} />
              </span>
            </div>
            <div className="mt-6">
              <Ladder />
            </div>
          </section>

          {empty ? (
            <section className="flex items-center gap-4 rounded-[28px] bg-aura-tint p-5">
              <Mascot size={70} mood="smile" />
              <div className="flex-1">
                <p className="font-semibold text-aura-deep">You&apos;ll join a league after your first lesson</p>
                <p className="text-[15px] text-aura-deep/80">New learners start in Small Talker. This is what a league looks like.</p>
              </div>
            </section>
          ) : hidden ? (
            <section className="flex flex-col gap-3 rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06] sm:flex-row sm:items-center">
              <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-mist">
                <Icon name="eyeOff" size={22} />
              </span>
              <div className="flex-1">
                <p className="font-semibold">You&apos;re hidden from the league</p>
                <p className="text-[15px] text-mute">You still earn aura; other learners just can&apos;t see you.</p>
              </div>
              <ButtonLink href="/settings#privacy" variant="soft" size="sm">
                Change
              </ButtonLink>
            </section>
          ) : (
            me &&
            above && (
              <section className="rounded-[28px] bg-aura-tint p-5" aria-label="Your position">
                <p className="text-[15px] font-semibold text-aura-deep">
                  You&apos;re 4th with {me.aura.toLocaleString("en-GB")} aura
                </p>
                <p className="mt-1 text-aura-deep/80">
                  {toPodium} aura to the promotion zone. One conversation is worth about 60. Pass {above.name} to get there.
                </p>
                <ButtonLink href="/practice/conversation" variant="primary" size="sm" icon="chat" className="mt-4">
                  Start a conversation
                </ButtonLink>
              </section>
            )
          )}

          <div className="hidden pt-4 lg:block">
            <Podium rows={base} />
          </div>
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
          <ol className="flex flex-col">
            {rows.map((p, i) => {
              const showUp = filter === "all" && p.rank === UP + 1;
              const showDown = filter === "all" && p.rank === base.length - DOWN + 1;
              return (
                <Fragment key={p.name}>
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
                    aria-label={`${p.rank}. ${p.you ? "You" : p.name}, ${p.aura} aura${p.rank <= UP ? ", promotion zone" : p.rank > base.length - DOWN ? ", drop zone" : ""}`}
                  >
                    <span className={`w-6 text-center font-bold tabular ${p.rank <= UP ? "text-good" : p.rank > base.length - DOWN ? "text-bad" : "text-faint"}`}>{p.rank}</span>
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
            Learners shown here are made up for the prototype. You can hide yourself from leagues in{" "}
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
