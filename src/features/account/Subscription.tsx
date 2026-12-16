"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { ACCENTS } from "@/design/accents";
import { Mascot } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Confetti, Sheet } from "@/design/overlay";
import { Button, ButtonLink, Segmented } from "@/design/ui";
import { KineticText } from "@/design/kinetic";
import { useApi } from "@/lib/api";
import { usePlusCheckout, type PlusProduct } from "@/lib/checkout";
import { useLearner } from "@/lib/session";
import type { Payment, PublicInfo } from "@/lib/types";
import { useAppAccent } from "../app/accent";
import { CompareTable, Plans } from "../site/Plans";

const PERKS: { icon: IconName; title: string; body: string; href: string }[] = [
  { icon: "chat", title: "Unlimited conversations", body: "Every scenario, as often as you like.", href: "/practice/conversation" },
  { icon: "refresh", title: "Unlimited revision", body: "Your mistakes, brought back at the right time.", href: "/revision" },
  { icon: "star", title: "Bonus lessons", body: "Extra lessons near the end of each path.", href: "/roadmap" },
];

const day = (iso: string) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const daysUntil = (iso: string) => Math.max(0, Math.ceil((new Date(`${iso}T00:00:00+05:30`).getTime() - Date.now()) / 86_400_000));
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Welcome({ open, onClose }: { open: boolean; onClose: () => void }) {
  const accent = useAppAccent();
  const reduce = useReducedMotion();
  return (
    <>
      <Confetti fire={open ? 1 : 0} count={110} />
      <Sheet open={open} onClose={onClose} title="Welcome to Plus" hideTitle accent={accent}>
        <div className="flex flex-col items-center gap-3 text-center">
          <motion.div initial={reduce ? false : { y: 30, scale: 0.6 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 13 }} className="relative">
            <Mascot size={120} mood="grin" accent={accent} />
            <span className="absolute -top-2 -right-3 inline-flex size-11 rotate-12 items-center justify-center rounded-full bg-au text-night ring-4 ring-paper">
              <Icon name="crown" size={22} />
            </span>
          </motion.div>
          <p className="display text-[44px]">Welcome to Plus</p>
          <p className="max-w-[34ch] text-night/75">Every scenario, unlimited conversations and unlimited revision are unlocked now.</p>
          <ButtonLink href="/practice/conversation" variant="primary" block icon="chat" className="mt-2" onClick={onClose}>
            Start a conversation
          </ButtonLink>
        </div>
      </Sheet>
    </>
  );
}

function Payments() {
  const { data } = useApi<{ payments: Payment[] }>("/api/me/payments");
  if (!data || data.payments.length === 0) return null;
  return (
    <section aria-labelledby="pay-h" className="mt-10">
      <h2 id="pay-h" className="mb-4 text-xl font-semibold">
        Payments
      </h2>
      <div className="overflow-x-auto rounded-[28px] bg-white ring-1 ring-night/[0.07]">
        <table className="w-full min-w-[520px] text-left text-[15px]">
          <thead>
            <tr className="border-b border-line text-mute">
              <th scope="col" className="px-6 py-3 font-semibold">
                Date
              </th>
              <th scope="col" className="px-6 py-3 font-semibold">
                What
              </th>
              <th scope="col" className="px-6 py-3 font-semibold">
                Paid with
              </th>
              <th scope="col" className="px-6 py-3 text-right font-semibold">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {data.payments.map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0">
                <td className="px-6 py-3 tabular">{p.paidAt ? new Date(p.paidAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "–"}</td>
                <td className="px-6 py-3">{p.label}</td>
                <td className="px-6 py-3 text-mute capitalize">{p.method ?? "–"}</td>
                <td className="px-6 py-3 text-right font-semibold tabular">{rupees(p.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[14px] text-mute">
        Questions about a payment?{" "}
        <Link href="/contact" className="font-semibold underline underline-offset-2">
          Contact us
        </Link>
        .
      </p>
    </section>
  );
}

function AddTime({ onBuy, busy }: { onBuy: (p: PlusProduct) => void; busy: boolean }) {
  const { data } = useApi<PublicInfo>("/api/public", { revalidateIfStale: false });
  const [p, setP] = useState<PlusProduct>("plus_year");
  if (!data?.payments) return null;
  const options = (["plus_month", "plus_year"] as const).filter((x) => data.prices[x] !== null);
  if (!options.length) return null;
  const pick = options.includes(p) ? p : options[0];
  return (
    <div className="flex flex-col gap-3 sm:items-end">
      {options.length > 1 && (
        <Segmented
          label="Add"
          size="sm"
          value={pick}
          onChange={setP}
          options={options.map((x) => ({ value: x, label: x === "plus_year" ? "1 year" : "1 month" }))}
        />
      )}
      <Button variant="light" icon="plus" disabled={busy} onClick={() => onBuy(pick)}>
        {busy ? "Opening checkout…" : `Add ${pick === "plus_year" ? "a year" : "a month"} for ₹${data.prices[pick]!.toLocaleString("en-IN")}`}
      </Button>
    </div>
  );
}

export function Subscription() {
  const { plan, learner } = useLearner();
  const [welcome, setWelcome] = useState(false);
  const wasPlus = plan.tier === "plus";
  const checkout = usePlusCheckout(() => {
    if (!wasPlus) window.setTimeout(() => setWelcome(true), 250);
  });
  const plus = plan.tier === "plus";

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <KineticText as="h1" trigger="mount" pace="title" text="Subscription" className="display text-[clamp(36px,8.5vw,80px)]" />
      <p className="mt-2 max-w-[56ch] text-[17px] text-night/75">
        {plus ? "You're on Plus. Here's what it unlocks and how long it lasts." : "You're on Free. Plus removes the daily limits on conversations and revision, and unlocks every scenario and the bonus lessons."}
      </p>

      {checkout.error && (
        <p role="alert" className="mt-6 flex gap-2 rounded-2xl bg-bad-tint p-4 text-[15px] text-bad">
          <Icon name="info" size={18} className="mt-0.5 shrink-0" /> {checkout.error}
        </p>
      )}
      {checkout.state === "checking" && (
        <p role="status" className="mt-6 rounded-2xl bg-aura-tint p-4 text-[15px] text-aura-deep">
          Payment received. Switching on Plus…
        </p>
      )}

      {plus ? (
        <>
          <section className="relative mt-8 overflow-hidden rounded-[36px] bg-night p-6 text-white sm:p-8" aria-labelledby="plan-h">
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-20 size-80 rounded-full bg-aura/45 blur-3xl" />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full bg-au px-3 py-1 text-[13px] font-bold text-night">
                  <Icon name="crown" size={14} /> Plus
                </p>
                <h2 id="plan-h" className="display-tight mt-3 text-[clamp(30px,3.6vw,44px)]">
                  {plan.until ? `${daysUntil(plan.until)} days of Plus left` : "Plus is on"}
                </h2>
                {plan.until && (
                  <p className="mt-1 text-white/70">
                    Plus lasts until {day(plan.until)}. It doesn&apos;t renew by itself; add time whenever you like and it stacks.
                  </p>
                )}
              </div>
              <AddTime onBuy={checkout.buy} busy={checkout.busy} />
            </div>
          </section>
          <h2 className="mt-10 mb-4 text-xl font-semibold">Your Plus extras</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {PERKS.map((p) => (
              <li key={p.title}>
                <Link
                  href={p.href === "/roadmap" ? `${ACCENTS[learner.accent].href}/roadmap` : p.href}
                  className="group flex h-full flex-col gap-3 rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06] transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-au text-night">
                    <Icon name={p.icon} size={24} />
                  </span>
                  <span className="font-semibold">{p.title}</span>
                  <span className="text-[15px] text-mute">{p.body}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="mt-8">
          <Plans current="free" signedIn onBuy={checkout.buy} busy={checkout.busy} />
          <h2 className="mt-12 mb-4 text-xl font-semibold">Free and Plus, side by side</h2>
          <CompareTable />
        </div>
      )}

      <Payments />
      <Welcome open={welcome} onClose={() => setWelcome(false)} />
    </div>
  );
}
