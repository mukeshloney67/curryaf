"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { ACCENTS } from "@/design/accents";
import { Mascot } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Confetti, Sheet, toast } from "@/design/overlay";
import { Button, ButtonLink, Chip } from "@/design/ui";
import { setProto, useProto } from "@/prototype/store";
import { useAppAccent } from "../app/accent";
import { CompareTable, Plans, PRICE } from "../site/Plans";
import { KineticText } from "@/design/kinetic";

const PERKS: { icon: IconName; title: string; body: string; href: string }[] = [
  { icon: "chat", title: "Every conversation", body: "Interviews, flat viewings, first dates and more.", href: "/practice/conversation" },
  { icon: "refresh", title: "Personal revision", body: "Your mistakes, brought back at the right time.", href: "/revision" },
  { icon: "slow", title: "Slow-mo audio", body: "Hear any clip at 0.75× with the full transcript.", href: "/practice/listening" },
  { icon: "wifiOff", title: "Offline lessons", body: "Download a unit before the flight.", href: "/roadmap" },
];

const REASONS = ["Too expensive", "Not using it enough", "Free is enough for me", "Missing something I need", "Something else"];

function StartTrial({ open, onClose, onStarted }: { open: boolean; onClose: () => void; onStarted: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Start your free week of Plus" description="Everything unlocks now. Cancel before the week ends and you pay nothing.">
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-2.5 rounded-[24px] bg-white p-5 ring-1 ring-night/[0.06]">
          {["Today: Plus unlocks", "Day 5: we remind you the trial is ending", `Day 7: ₹${PRICE.yearly.toLocaleString("en-IN")} a year starts (example price)`].map((t, i) => (
            <li key={t} className="flex items-center gap-3">
              <span className={`inline-flex size-8 items-center justify-center rounded-full text-sm font-bold ${i === 0 ? "bg-au text-night" : "bg-mist text-mute"}`}>{i + 1}</span>
              <span className="text-[15px]">{t}</span>
            </li>
          ))}
        </ul>
        <p className="flex gap-2 rounded-2xl bg-warn-tint p-4 text-[14px] text-warn">
          <Icon name="info" size={18} className="mt-0.5 shrink-0" />
          This is a design prototype. No payment details are collected and nothing is charged. In the real product, this step opens a secure checkout.
        </p>
        <div className="flex gap-2">
          <Button variant="soft" block onClick={onClose}>
            Not now
          </Button>
          <Button variant="primary" block icon="crown" onClick={onStarted}>
            Simulate trial start
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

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
          <p className="max-w-[34ch] text-night/75">Every scenario, unlimited practice and your personal revision are unlocked. Your trial runs for seven days.</p>
          <ButtonLink href="/practice/conversation" variant="primary" block icon="chat" className="mt-2" onClick={onClose}>
            Try a Plus conversation
          </ButtonLink>
        </div>
      </Sheet>
    </>
  );
}

function Cancel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [reason, setReason] = useState<string | null>(null);
  return (
    <Sheet open={open} onClose={onClose} title="Cancel Plus?" description="You keep Plus until the end of your trial. After that you're back on Free, and your progress stays.">
      <div className="flex flex-col gap-5">
        <div>
          <p className="text-[15px] font-semibold">You&apos;ll lose</p>
          <ul className="mt-2 flex flex-col gap-1.5 text-[15px] text-night/80">
            {["All but 3 conversation scenarios", "Personal revision", "Offline lessons", "Unlimited speaking feedback"].map((x) => (
              <li key={x} className="flex gap-2">
                <Icon name="x" size={18} className="mt-0.5 shrink-0 text-bad" /> {x}
              </li>
            ))}
          </ul>
        </div>
        <fieldset>
          <legend className="text-[15px] font-semibold">Why are you leaving? (optional)</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <Chip key={r} on={reason === r} aria-pressed={reason === r} onClick={() => setReason(reason === r ? null : r)}>
                {r}
              </Chip>
            ))}
          </div>
        </fieldset>
        <div className="flex gap-2">
          <Button variant="primary" block onClick={onClose}>
            Keep Plus
          </Button>
          <Button
            variant="danger"
            block
            onClick={() => {
              setProto({ plan: "free" });
              toast("Plus cancelled. You're back on Free.", { icon: "check" });
              onClose();
            }}
          >
            Cancel Plus
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

export function Subscription() {
  const s = useProto();
  const [trial, setTrial] = useState(false);
  const [welcome, setWelcome] = useState(false);
  const [cancel, setCancel] = useState(false);
  const plus = s.plan === "plus";

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <KineticText as="h1" trigger="mount" pace="title" text="Subscription" className="display text-[clamp(36px,8.5vw,80px)]" />
      <p className="mt-2 max-w-[56ch] text-[17px] text-night/75">
        {plus ? "You're on Plus. Here's what it unlocks and how to manage it." : "You're on Free. Plus adds unlimited practice, every scenario and revision built from your mistakes."}
      </p>

      {plus ? (
        <>
          <section className="relative mt-8 overflow-hidden rounded-[36px] bg-night p-6 text-white sm:p-8" aria-labelledby="plan-h">
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-20 size-80 rounded-full bg-aura/45 blur-3xl" />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full bg-au px-3 py-1 text-[13px] font-bold text-night">
                  <Icon name="crown" size={14} /> Plus · free trial
                </p>
                <h2 id="plan-h" className="display-tight mt-3 text-[clamp(30px,3.6vw,44px)]">
                  7 days left in your trial
                </h2>
                <p className="mt-1 text-white/70">Then ₹{PRICE.yearly.toLocaleString("en-IN")} a year (example price). We&apos;ll remind you two days before.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="light" onClick={() => toast("Prototype: billing changes not available", { icon: "info" })}>
                  Switch to monthly
                </Button>
                <Button variant="ghost" className="text-white hover:bg-white/10" onClick={() => setCancel(true)}>
                  Cancel Plus
                </Button>
              </div>
            </div>
          </section>
          <h2 className="mt-10 mb-4 text-xl font-semibold">Your Plus extras</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {PERKS.map((p) => (
              <li key={p.title}>
                <Link href={p.href === "/roadmap" ? `${ACCENTS[s.accent].href}/roadmap` : p.href} className="group flex h-full flex-col gap-3 rounded-[28px] bg-white p-5 ring-1 ring-night/[0.06] transition hover:-translate-y-0.5 hover:shadow-lift">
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
          <Plans current="free" signedIn onChoosePlus={() => setTrial(true)} />
          <h2 className="mt-12 mb-4 text-xl font-semibold">Free and Plus, side by side</h2>
          <CompareTable />
        </div>
      )}

      <StartTrial
        open={trial}
        onClose={() => setTrial(false)}
        onStarted={() => {
          setTrial(false);
          setProto({ plan: "plus" });
          window.setTimeout(() => setWelcome(true), 250);
        }}
      />
      <Welcome open={welcome} onClose={() => setWelcome(false)} />
      <Cancel key={String(cancel)} open={cancel} onClose={() => setCancel(false)} />
    </div>
  );
}
