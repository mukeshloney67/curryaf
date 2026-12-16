"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Icon } from "@/design/icons";
import { Button, ButtonLink, Segmented, Tag } from "@/design/ui";
import { useApi } from "@/lib/api";
import type { PlusProduct } from "@/lib/checkout";
import type { PublicInfo } from "@/lib/types";

/** What each plan includes: exactly what the server enforces (see src/server/plans.ts). */
const FREE = [
  "Every lesson in all three accents, apart from a few Plus bonus lessons",
  "Speaking and pronunciation practice with word-by-word feedback",
  "3 conversations a day",
  "10 revision cards a day",
  "Daily challenges, streaks, Aura and weekly leagues",
];
const PLUS = ["Everything in Free", "Unlimited conversations", "Every conversation scenario", "Unlimited revision from your own mistakes", "Bonus lessons in each accent"];

export const COMPARE_ROWS: [string, string | boolean, string | boolean][] = [
  ["Lessons in all three accents", true, true],
  ["Bonus lessons", false, true],
  ["Speaking and pronunciation feedback", "Unlimited", "Unlimited"],
  ["Conversations", "3 a day", "Unlimited"],
  ["Conversation scenarios", "Most scenarios", "Every scenario"],
  ["Revision cards", "10 a day", "Unlimited"],
  ["Daily challenges, streaks and leagues", true, true],
  ["Ads", "None", "None"],
];

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function Plans({ current, onBuy, busy = false, signedIn = false }: { current?: "free" | "plus"; onBuy?: (p: PlusProduct) => void; busy?: boolean; signedIn?: boolean }) {
  const { data } = useApi<PublicInfo>("/api/public", { revalidateIfStale: false });
  const month = data?.prices.plus_month ?? null;
  const year = data?.prices.plus_year ?? null;
  const [cycle, setCycle] = useState<"monthly" | "yearly">("yearly");
  const both = month !== null && year !== null;
  const c = !both ? (year !== null ? "yearly" : "monthly") : cycle;
  const price = c === "yearly" ? year : month;
  const perMonth = price === null ? null : c === "yearly" ? Math.round(price / 12) : price;
  const saving = both ? Math.round((1 - year! / (month! * 12)) * 100) : 0;
  const open = !!data?.payments && price !== null;
  const product: PlusProduct = c === "yearly" ? "plus_year" : "plus_month";
  return (
    <div>
      {both && (
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <Segmented
            label="Length"
            value={cycle}
            onChange={setCycle}
            options={[
              { value: "monthly", label: "1 month" },
              { value: "yearly", label: "1 year" },
            ]}
          />
          {saving > 0 && <Tag tone="good">Save {saving}% with a year</Tag>}
        </div>
      )}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="flex flex-col rounded-[32px] bg-white p-7 ring-1 ring-night/[0.07] sm:p-9">
          <h3 className="text-xl font-semibold">Free</h3>
          <p className="mt-1 text-mute">Everything you need to start a habit.</p>
          <p className="display mt-6 text-[64px] leading-none">₹0</p>
          <p className="mt-2 text-sm text-mute">Free for as long as you like</p>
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
              No limits
            </Tag>
          </div>
          <p className="relative mt-1 text-white/70">For when three conversations a day isn&apos;t enough.</p>
          <div className="relative mt-6 flex min-h-16 items-end gap-2">
            {perMonth === null ? (
              <span className="display text-[40px] leading-none">{data ? "Price soon" : "…"}</span>
            ) : (
              <>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={perMonth} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} className="display text-[64px] leading-none">
                    {rupees(perMonth)}
                  </motion.span>
                </AnimatePresence>
                <span className="mb-2 text-white/70">/ month</span>
              </>
            )}
          </div>
          <p className="relative mt-2 text-sm text-white/70">
            {price === null
              ? "Plus prices are being finalised."
              : c === "yearly"
                ? `${rupees(price)} once for a year. Doesn't renew by itself.`
                : `${rupees(price)} once for 30 days. Doesn't renew by itself.`}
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
                You&apos;re on Plus
              </Button>
            ) : !open ? (
              <Button variant="light" size="lg" block disabled className="ring-0">
                {data ? "Plus opens soon" : "Loading…"}
              </Button>
            ) : onBuy ? (
              <Button variant="accent" size="lg" block onClick={() => onBuy(product)} disabled={busy} data-accent="au" icon="crown">
                {busy ? "Opening checkout…" : `Get Plus for ${rupees(price!)}`}
              </Button>
            ) : (
              <ButtonLink href={signedIn ? "/subscription" : "/join?plan=plus"} variant="accent" size="lg" block data-accent="au" icon="crown">
                Get Plus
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
