"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Icon } from "@/design/icons";
import { Button, ButtonLink, Segmented, Tag } from "@/design/ui";

/** Concept pricing. Prices are placeholders for the design and are labelled as such everywhere they appear. */
export const PRICE = { monthly: 199, yearly: 1499 };

const FREE = ["Daily set of lessons in any accent", "Speaking practice with word-level feedback", "Flashcards and saved words", "Streaks, Aura and weekly leagues"];
const PLUS = ["Unlimited lessons and practice", "Every conversation scenario", "Personalised revision from your mistakes", "Offline lessons", "Slow-mo audio and full transcripts", "No ads, ever"];

export const COMPARE_ROWS: [string, string | boolean, string | boolean][] = [
  ["Lessons in all three accents", true, true],
  ["Daily practice", "One set a day", "Unlimited"],
  ["Speaking feedback", "5 a day", "Unlimited"],
  ["Conversation scenarios", "3 starter scenarios", "All scenarios"],
  ["Personalised revision", false, true],
  ["Offline lessons", false, true],
  ["Streak freezes", "1 a week", "3 a week"],
  ["Ads", "Light, never mid-lesson", "None"],
];

export function Plans({ current, onChoosePlus, signedIn = false }: { current?: "free" | "plus"; onChoosePlus?: () => void; signedIn?: boolean }) {
  const [cycle, setCycle] = useState<"monthly" | "yearly">("yearly");
  const perMonth = cycle === "yearly" ? Math.round(PRICE.yearly / 12) : PRICE.monthly;
  const saving = Math.round((1 - PRICE.yearly / (PRICE.monthly * 12)) * 100);
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <Segmented
          label="Billing"
          value={cycle}
          onChange={setCycle}
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly" },
          ]}
        />
        <Tag tone="good">Save {saving}% yearly</Tag>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="flex flex-col rounded-[32px] bg-white p-7 ring-1 ring-night/[0.07] sm:p-9">
          <h3 className="text-xl font-semibold">Free</h3>
          <p className="mt-1 text-mute">Everything you need to start a habit.</p>
          <p className="display mt-6 text-[64px] leading-none">₹0</p>
          <p className="mt-2 text-sm text-mute">Free forever</p>
          <ul className="mt-7 flex flex-col gap-3">
            {FREE.map((f) => (
              <li key={f} className="flex gap-3 text-[16px]">
                <Icon name="check" size={20} className="mt-0.5 shrink-0 text-good" /> {f}
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-8">
            {current === "free" ? (
              <Button variant="light" size="lg" block disabled>
                Your current plan
              </Button>
            ) : (
              <ButtonLink href={signedIn ? "/home" : "/join"} variant="light" size="lg" block>
                {signedIn ? "Keep using Free" : "Start free"}
              </ButtonLink>
            )}
          </div>
        </div>

        <div className="relative flex flex-col overflow-hidden rounded-[32px] bg-night p-7 text-white sm:p-9">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-aura/40 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <h3 className="text-xl font-semibold">CurryAF Plus</h3>
            <Tag tone="aura" icon="crown">
              Most practice
            </Tag>
          </div>
          <p className="relative mt-1 text-white/70">For when ten minutes isn't enough.</p>
          <div className="relative mt-6 flex items-end gap-2">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={perMonth} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} className="display text-[64px] leading-none">
                ₹{perMonth}
              </motion.span>
            </AnimatePresence>
            <span className="mb-2 text-white/70">/ month</span>
          </div>
          <p className="relative mt-2 text-sm text-white/70">
            {cycle === "yearly" ? `₹${PRICE.yearly.toLocaleString("en-IN")} billed yearly` : "Billed monthly, cancel any time"} ·{" "}
            <span className="rounded border border-dashed border-white/40 px-1.5 py-0.5 text-[12px] font-semibold">Example price</span>
          </p>
          <ul className="relative mt-7 flex flex-col gap-3">
            {PLUS.map((f) => (
              <li key={f} className="flex gap-3 text-[16px]">
                <Icon name="check" size={20} className="mt-0.5 shrink-0 text-au" /> {f}
              </li>
            ))}
          </ul>
          <div className="relative mt-auto pt-8">
            {current === "plus" ? (
              <Button variant="light" size="lg" block disabled className="ring-0">
                You're on Plus
              </Button>
            ) : onChoosePlus ? (
              <Button variant="accent" size="lg" block onClick={onChoosePlus} className="bg-au text-night [--ledge:#6B4800]">
                Try Plus free for 7 days
              </Button>
            ) : (
              <ButtonLink href="/join?plan=plus" size="lg" block className="bg-au text-night [--ledge:#6B4800]">
                Try Plus free for 7 days
              </ButtonLink>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CompareTable() {
  const cell = (v: string | boolean) =>
    v === true ? (
      <Icon name="check" size={20} className="text-good" aria-label="Included" />
    ) : v === false ? (
      <span className="text-faint" aria-label="Not included">
        —
      </span>
    ) : (
      <span>{v}</span>
    );
  return (
    <div className="overflow-x-auto rounded-[28px] bg-white ring-1 ring-night/[0.07]">
      <table className="w-full min-w-[560px] text-left text-[15px]">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="px-6 py-4 font-semibold text-mute">
              Feature
            </th>
            <th scope="col" className="px-6 py-4 font-semibold">
              Free
            </th>
            <th scope="col" className="px-6 py-4 font-semibold">
              Plus
            </th>
          </tr>
        </thead>
        <tbody>
          {COMPARE_ROWS.map(([f, a, b]) => (
            <tr key={f} className="border-b border-line last:border-0">
              <th scope="row" className="px-6 py-4 font-medium">
                {f}
              </th>
              <td className="px-6 py-4 text-night/80">{cell(a)}</td>
              <td className="px-6 py-4 font-semibold">{cell(b)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
