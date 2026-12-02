"use client";

import Link from "next/link";
import { useState } from "react";
import { Breadcrumb, SiteFooter, SiteNav } from "@/components/site";
import { toast } from "@/components/toast";
import { ArrowCircle, Chinu } from "@/components/ui";
import { EXAMS, PLAN_FEATURES } from "@/data/sample";
import { WithQuery } from "@/lib/query";
import { useHydrated } from "@/lib/store";
import { planName, usePlan, type Plan } from "@/lib/user";

type Choice = "month" | "year" | "pack";
type Method = "upi" | "card" | "netbanking";

const CHOICES: { id: Choice; title: string; price: string; per: string; note: string }[] = [
  { id: "month", title: "Pro · monthly", price: "[YOUR PRICE]", per: "/ month", note: "cancel anytime" },
  { id: "year", title: "Pro · yearly", price: "[YOUR PRICE]", per: "/ year", note: "save [X]% vs monthly" },
  { id: "pack", title: "Exam pack", price: "[YOUR PRICE]", per: "one-time", note: "one exam, valid until exam day" },
];
const METHODS: [Method, string, string][] = [
  ["upi", "UPI", "GPay, PhonePe, Paytm, BHIM"],
  ["card", "card", "debit or credit"],
  ["netbanking", "net banking", "all major banks"],
];
const SECTION = "flex flex-col gap-4 rounded-[30px] border-[3px] border-ink bg-white p-[clamp(20px,3vw,30px)] shadow-hard";
const STEP = "font-display text-[clamp(26px,2.6vw,34px)] leading-none font-extrabold tracking-[-0.04em]";

export default function CheckoutView() {
  return (
    <WithQuery>
      {(q) => {
        const plan = q.get("plan");
        const start: Choice = plan === "pack" ? "pack" : q.get("billing") === "year" ? "year" : "month";
        const exam = q.get("exam");
        return <Checkout key={`${start}|${exam}`} start={start} startExam={exam && EXAMS.includes(exam) ? exam : EXAMS[0]} />;
      }}
    </WithQuery>
  );
}

function Checkout({ start, startExam }: { start: Choice; startExam: string }) {
  const ready = useHydrated();
  const [plan, setPlan] = usePlan();
  const [choice, setChoice] = useState<Choice>(start);
  const [exam, setExam] = useState(startExam);
  const [method, setMethod] = useState<Method>("upi");
  const [done, setDone] = useState<Plan | null>(null);

  const picked = CHOICES.find((c) => c.id === choice)!;
  const next: Plan = choice === "pack" ? { tier: "pack", exam } : { tier: "pro", billing: choice };
  const already = plan.tier === next.tier && (next.tier === "pro" ? plan.billing === next.billing : plan.exam === next.exam);
  const features = choice === "pack" ? PLAN_FEATURES.pack : PLAN_FEATURES.pro;

  function confirm() {
    const since = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    const saved = { ...next, since };
    setPlan(saved);
    setDone(saved);
    toast(`${planName(saved)} is on in this browser. no money was taken.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav active="Pricing" />

      <header className="border-b-[3px] border-ink bg-pink">
        <div className="page-wrap flex flex-wrap items-end justify-between gap-[30px] pt-[34px] pb-[46px]">
          <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-3">
            <Breadcrumb items={[{ label: "Pricing", href: "/pricing" }, { label: "Checkout" }]} />
            <h1 className="flex flex-col">
              <span className="font-display text-[clamp(84px,12vw,190px)] leading-[0.8] font-extrabold tracking-[-0.07em]">{done ? "you're in." : "checkout."}</span>
              <span className="mt-2.5 font-serif text-[clamp(30px,3.6vw,54px)] leading-[1.05] font-normal italic">
                {done ? `${planName(done)} is unlocked. go cook.` : "two taps, then back to the questions."}
              </span>
            </h1>
          </div>
          <Chinu width={100} mood={done ? "big" : "smile"} className="anim-wiggle" />
        </div>
      </header>

      {done ? (
        <section className="page-wrap flex flex-wrap items-start gap-8 pt-12 pb-20">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-4 rounded-[32px] border-[3px] border-ink bg-lime p-[clamp(22px,3vw,34px)] shadow-[7px_7px_0_#0B0B0F]" role="status">
            <span className="anim-pop self-start rounded-full bg-ink px-3.5 py-1.5 text-xs font-extrabold tracking-[0.14em] text-lime">PLAN ACTIVE</span>
            <span className="font-display text-[clamp(48px,6vw,80px)] leading-[0.9] font-extrabold tracking-[-0.05em]">{planName(done)}</span>
            <p className="text-lg leading-normal font-semibold">
              {done.tier === "pack" ? `Every ${done.exam} mock and its past papers are open now.` : "Every mock, the full PYQ library and unlimited practice are open now."}
            </p>
            <p className="rounded-2xl border-2 border-dashed border-ink bg-white px-4 py-3 text-sm font-bold">
              Preview build: payments aren&apos;t switched on, so no money was taken and no invoice was made. The plan lives in this browser only.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/mock-tests" className="flex h-14 items-center gap-3 rounded-full bg-ink pr-2 pl-[22px] font-display text-lg font-extrabold text-lime">
                open the mocks <ArrowCircle size={40} bg="#D4FF3F" color="#0B0B0F" />
              </Link>
              <Link href="/dashboard" className="flex h-14 items-center rounded-full border-[2.5px] border-ink bg-white px-[22px] font-display text-lg font-extrabold">dashboard</Link>
              <Link href="/profile?tab=plan" className="flex h-14 items-center rounded-full border-[2.5px] border-ink px-[22px] text-base font-extrabold">manage plan</Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="page-wrap flex flex-wrap items-start gap-8 pt-12 pb-20">
          <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-6">
            <div className={SECTION}>
              <h2 className={STEP}>1 · pick the plan</h2>
              <div role="radiogroup" aria-label="Plan" className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-3">
                {CHOICES.map((c) => {
                  const on = choice === c.id;
                  return (
                    <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => setChoice(c.id)} className={`flex min-h-[132px] cursor-pointer flex-col items-start gap-1.5 rounded-[22px] border-[2.5px] border-ink p-4 text-left ${on ? "-rotate-1 bg-ink text-white shadow-[4px_4px_0_#FF8AD1]" : "bg-cream"}`}>
                      <span className="font-display text-xl font-extrabold tracking-[-0.02em]">{c.title}</span>
                      <span className={`font-display text-2xl font-extrabold ${on ? "text-lime" : ""}`}>{c.price}</span>
                      <span className="text-sm font-bold">{c.per} · {c.note}</span>
                    </button>
                  );
                })}
              </div>
              {choice === "pack" && (
                <label className="flex max-w-[420px] flex-col gap-1.5 text-sm font-extrabold">
                  which exam?
                  <select value={exam} onChange={(e) => setExam(e.target.value)} className="min-h-12 rounded-2xl border-[2.5px] border-ink bg-white px-3.5 text-base font-bold focus:outline-3 focus:outline-offset-2 focus:outline-electric">
                    {EXAMS.map((e) => <option key={e}>{e}</option>)}
                  </select>
                </label>
              )}
            </div>

            <div className={SECTION}>
              <h2 className={STEP}>2 · how you&apos;ll pay</h2>
              <div role="radiogroup" aria-label="Payment method" className="flex flex-wrap gap-2.5">
                {METHODS.map(([id, label, sub]) => {
                  const on = method === id;
                  return (
                    <button key={id} type="button" role="radio" aria-checked={on} onClick={() => setMethod(id)} className={`flex min-h-[60px] flex-[1_1_160px] cursor-pointer flex-col items-start justify-center rounded-[18px] border-[2.5px] border-ink px-4 py-2 text-left ${on ? "bg-lime shadow-hard-sm" : "bg-white"}`}>
                      <span className="text-base font-extrabold">{label}</span>
                      <span className="text-xs font-bold text-zinc-700">{sub}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-sm font-semibold text-zinc-700">You&apos;ll finish paying on the payment provider&apos;s secure page. CurryAF never sees your card or UPI PIN.</p>
            </div>

            <div className="rounded-[24px] border-[2.5px] border-dashed border-ink bg-white px-5 py-4 text-[15px] leading-normal font-semibold">
              <strong>Preview build:</strong> payments aren&apos;t switched on yet. Confirming turns the plan on in this browser so you can try everything. No money is taken.
            </div>
          </div>

          <aside aria-labelledby="co-order" className="flex min-w-0 flex-[1_1_340px] flex-col gap-4 rounded-[32px] bg-ink p-[26px] text-white shadow-[7px_7px_0_#FF8AD1] lg:sticky lg:top-6">
            <h2 id="co-order" className="font-display text-[32px] font-extrabold tracking-[-0.04em]">your order</h2>
            <dl className="flex flex-col">
              {[
                ["plan", choice === "pack" ? `${exam} exam pack` : picked.title],
                ["billed", picked.per],
                ["pay with", METHODS.find((m) => m[0] === method)![1]],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b-2 border-dashed border-zinc-700 py-3">
                  <dt className="text-sm font-bold text-zinc-400">{k}</dt>
                  <dd className="text-right text-[15px] font-extrabold">{v}</dd>
                </div>
              ))}
            </dl>
            <ul className="flex flex-col gap-2 text-sm font-semibold text-zinc-300">
              {features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0"><path d="M5 12l5 5 9-10" /></svg>
                  {f}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-baseline justify-between gap-2.5">
              <span className="font-serif text-[26px] italic">total</span>
              <span className="font-display text-[28px] font-extrabold tracking-[-0.03em] text-lime">{picked.price}</span>
            </div>
            {ready && already ? (
              <Link href="/profile?tab=plan" className="flex min-h-[62px] items-center justify-center rounded-full border-[2.5px] border-lime font-display text-lg font-extrabold text-lime">
                you&apos;re already on this plan · manage
              </Link>
            ) : (
              <button type="button" onClick={confirm} className="flex min-h-[62px] cursor-pointer items-center justify-between gap-3 rounded-full bg-lime pr-2 pl-6 font-display text-[20px] font-extrabold text-ink shadow-[4px_4px_0_#FF8AD1]">
                confirm (preview) <ArrowCircle size={46} bg="#0B0B0F" color="#D4FF3F" />
              </button>
            )}
            <p className="text-[13px] leading-normal text-zinc-400">
              GST invoice with every real payment. See the <Link href="/refunds" className="underline">refund policy</Link>.
            </p>
          </aside>
        </section>
      )}

      <SiteFooter extra={<Link href="/refunds" className="underline">Refund policy</Link>} />
    </div>
  );
}
