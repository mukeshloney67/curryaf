"use client";

import Link from "next/link";
import { useState } from "react";
import Gate from "@/components/Gate";
import { Breadcrumb, SiteFooter, SiteNav } from "@/components/site";
import { toast } from "@/components/toast";
import { ArrowCircle, Chinu } from "@/components/ui";
import { planFeatures } from "@/data/plans";
import { EXAMS } from "@/data/sample";
import type { Order } from "@/lib/types";
import { api, errorText } from "@/lib/api";
import { WithQuery } from "@/lib/query";
import { packFor, planName, priceText, useMe, usePlan, usePublic, type Plan } from "@/lib/user";

type Choice = "month" | "year" | "pack";
type Product = "pro_month" | "pro_year" | "pack";

const PRODUCT: Record<Choice, Product> = { month: "pro_month", year: "pro_year", pack: "pack" };
const CHOICES: { id: Choice; title: string; per: string; billed: string }[] = [
  { id: "month", title: "Pro · monthly", per: "/ month", billed: "once, for 1 month" },
  { id: "year", title: "Pro · yearly", per: "/ year", billed: "once, for 12 months" },
  { id: "pack", title: "Exam pack", per: "one exam", billed: "once, for 6 months" },
];
const SECTION = "flex flex-col gap-4 rounded-[30px] border-[3px] border-ink bg-white p-[clamp(20px,3vw,30px)] shadow-hard";
const STEP = "font-display text-[clamp(26px,2.6vw,34px)] leading-none font-extrabold tracking-[-0.04em]";

/* ── Razorpay's checkout window ──────────────────────────────────── */

type Paid = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayOptions = {
  key: string; amount: number; currency: string; name: string; description: string; order_id: string;
  prefill: { contact?: string; name?: string }; theme: { color: string };
  handler: (r: Paid) => void;
  modal: { ondismiss: () => void; confirm_close: boolean };
};
type RazorpayWindow = { open(): void; on(event: "payment.failed", cb: (r: { error?: { description?: string } }) => void): void };

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayWindow;
  }
}

let loading: Promise<void> | null = null;

/** Loads Razorpay's script once, on the first "pay". */
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      s.remove();
      reject(new Error("Couldn't open the payment window. Check your connection and try again."));
    };
    document.body.appendChild(s);
  });
  return loading;
}

const dateText = (iso?: string) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");

export default function CheckoutView() {
  return (
    <Gate fallback={<div className="min-h-screen bg-pink" aria-busy="true" />}>
      {() => (
        <WithQuery>
          {(q) => {
            const start: Choice = q.get("plan") === "pack" ? "pack" : q.get("billing") === "year" ? "year" : "month";
            return <Checkout key={`${start}|${q.get("exam")}`} start={start} startExam={q.get("exam")} />;
          }}
        </WithQuery>
      )}
    </Gate>
  );
}

function Checkout({ start, startExam }: { start: Choice; startExam: string | null }) {
  const info = usePublic();
  const { mutate } = useMe();
  const [plan] = usePlan();
  const exams = (info?.exams.length ? info.exams : EXAMS).filter((e) => e !== "Other");
  const [choice, setChoice] = useState<Choice>(start);
  const [examPick, setExam] = useState<string | null>(startExam);
  const exam = examPick && exams.includes(examPick) ? examPick : exams[0];
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Plan | null>(null);

  const prices = info?.prices;
  const priceOf = (c: Choice) => prices?.[PRODUCT[c]] ?? null;
  const picked = CHOICES.find((c) => c.id === choice)!;
  const price = priceOf(choice);
  const month = priceOf("month");
  const year = priceOf("year");
  const yearSave = month && year ? Math.round((1 - year / (month * 12)) * 100) : 0;
  const features = planFeatures(info)[choice === "pack" ? "pack" : "pro"];

  const onPro = plan.tier === "pro";
  const myPack = choice === "pack" ? packFor(plan, exam) : undefined;
  const samePlan = choice === "pack" ? !!myPack : onPro;
  // Pro already opens every exam, so a pack on top would buy nothing.
  const blocked = choice === "pack" && onPro;
  const open = !!info?.payments && !!price;

  async function pay() {
    if (busy) return;
    setBusy(true);
    try {
      const order = await api<Order>("/api/checkout/order", { body: { product: PRODUCT[choice], ...(choice === "pack" ? { exam } : {}) } });
      await loadRazorpay();
      const rz = new window.Razorpay!({
        key: order.keyId, amount: order.amount, currency: order.currency, name: order.name, description: order.description,
        order_id: order.orderId, prefill: order.prefill, theme: { color: "#0B0B0F" },
        handler: async (paid) => {
          try {
            const r = await api<{ plan: Plan }>("/api/checkout/verify", { body: paid });
            await mutate();
            setDone(r.plan);
            window.scrollTo({ top: 0, behavior: "smooth" });
          } catch (e) {
            toast(errorText(e));
          } finally {
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false), confirm_close: true },
      });
      rz.on("payment.failed", (r) => toast(r.error?.description ? `${r.error.description} Nothing was charged.` : "The payment didn't go through. Nothing was charged."));
      rz.open();
    } catch (e) {
      toast(e instanceof Error && !("status" in e) ? e.message : errorText(e));
      setBusy(false);
    }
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
            <span className="anim-pop self-start rounded-full bg-ink px-3.5 py-1.5 text-xs font-extrabold tracking-[0.14em] text-lime">PAID · PLAN ACTIVE</span>
            <span className="font-display text-[clamp(48px,6vw,80px)] leading-[0.9] font-extrabold tracking-[-0.05em]">{choice === "pack" ? `${exam} pack` : planName(done)}</span>
            <p className="text-lg leading-normal font-semibold">
              {choice === "pack" ? `Every ${exam} mock and its past papers are open now.` : "Every mock, the full PYQ library and unlimited practice are open now."}
              {(() => {
                const until = choice === "pack" ? (packFor(done, exam)?.until ?? null) : (done.until ?? null);
                return until ? ` It runs until ${dateText(until)}, and doesn't renew by itself.` : "";
              })()}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/mock-tests" className="flex h-14 items-center gap-3 rounded-full bg-ink pr-2 pl-[22px] font-display text-lg font-extrabold text-lime">
                open the mocks <ArrowCircle size={40} bg="#D4FF3F" color="#0B0B0F" />
              </Link>
              <Link href="/dashboard" className="flex h-14 items-center rounded-full border-[2.5px] border-ink bg-white px-[22px] font-display text-lg font-extrabold">dashboard</Link>
              <Link href="/profile?tab=plan" className="flex h-14 items-center rounded-full border-[2.5px] border-ink px-[22px] text-base font-extrabold">see payments</Link>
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
                  const note = c.id === "month" ? "one payment, no auto-renew" : c.id === "year" ? (yearSave > 0 ? `save ${yearSave}% vs monthly` : "a full year in one go") : "one exam's mocks and papers";
                  return (
                    <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => setChoice(c.id)} className={`flex min-h-[132px] cursor-pointer flex-col items-start gap-1.5 rounded-[22px] border-[2.5px] border-ink p-4 text-left ${on ? "-rotate-1 bg-ink text-white shadow-[4px_4px_0_#FF8AD1]" : "bg-cream"}`}>
                      <span className="font-display text-xl font-extrabold tracking-[-0.02em]">{c.title}</span>
                      <span className={`font-display text-2xl font-extrabold ${on ? "text-lime" : ""}`}>{priceText(priceOf(c.id))}</span>
                      <span className="text-sm font-bold">{c.per} · {note}</span>
                    </button>
                  );
                })}
              </div>
              {choice === "pack" && (
                <label className="flex max-w-[420px] flex-col gap-1.5 text-sm font-extrabold">
                  which exam?
                  <select value={exam} onChange={(e) => setExam(e.target.value)} className="min-h-12 rounded-2xl border-[2.5px] border-ink bg-white px-3.5 text-base font-bold focus:outline-3 focus:outline-offset-2 focus:outline-electric">
                    {exams.map((e) => <option key={e}>{e}</option>)}
                  </select>
                </label>
              )}
            </div>

            <div className={SECTION}>
              <h2 className={STEP}>2 · how you&apos;ll pay</h2>
              <ul className="flex flex-wrap gap-2.5">
                {[["UPI", "GPay, PhonePe, Paytm, BHIM"], ["card", "debit or credit"], ["net banking", "all major banks"]].map(([label, sub]) => (
                  <li key={label} className="flex min-h-[60px] flex-[1_1_160px] flex-col justify-center rounded-[18px] border-[2.5px] border-ink bg-white px-4 py-2">
                    <span className="text-base font-extrabold">{label}</span>
                    <span className="text-xs font-bold text-zinc-700">{sub}</span>
                  </li>
                ))}
              </ul>
              <p className="text-sm font-semibold text-zinc-700">You pick the method in Razorpay&apos;s secure window. CurryAF never sees your card or UPI PIN.</p>
            </div>

            {plan.tier !== "free" && (
              <div className="rounded-[24px] border-[2.5px] border-dashed border-ink bg-white px-5 py-4 text-[15px] leading-normal font-semibold">
                {myPack ? `Your ${exam} pack runs until ${dateText(myPack.until)}.` : `You're on ${planName(plan)}${plan.until ? ` until ${dateText(plan.until)}` : ""}.`}{" "}
                {blocked ? "Pro already opens every exam, so you don't need a pack." : samePlan ? "Paying again adds the new time after that date." : ""}
              </div>
            )}
          </div>

          <aside aria-labelledby="co-order" className="flex min-w-0 flex-[1_1_340px] flex-col gap-4 rounded-[32px] bg-ink p-[26px] text-white shadow-[7px_7px_0_#FF8AD1] lg:sticky lg:top-6">
            <h2 id="co-order" className="font-display text-[32px] font-extrabold tracking-[-0.04em]">your order</h2>
            <dl className="flex flex-col">
              {[
                ["plan", choice === "pack" ? `${exam} exam pack` : picked.title],
                ["billed", picked.billed],
                ["renews", "never by itself"],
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
              <span className="font-display text-[28px] font-extrabold tracking-[-0.03em] text-lime">{priceText(price)}</span>
            </div>
            {blocked ? (
              <Link href="/profile?tab=plan" className="flex min-h-[62px] items-center justify-center rounded-full border-[2.5px] border-lime font-display text-lg font-extrabold text-lime">
                you&apos;ve got Pro · see your plan
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void pay()}
                disabled={!open || busy}
                className="flex min-h-[62px] cursor-pointer items-center justify-between gap-3 rounded-full bg-lime pr-2 pl-6 font-display text-[20px] font-extrabold text-ink shadow-[4px_4px_0_#FF8AD1] disabled:cursor-default disabled:opacity-60"
              >
                {busy ? "opening Razorpay…" : samePlan ? `extend · pay ${priceText(price)}` : `pay ${priceText(price)}`} <ArrowCircle size={46} bg="#0B0B0F" color="#D4FF3F" />
              </button>
            )}
            {info && !open && <p className="text-sm font-bold text-pink">Payments aren&apos;t switched on yet. Nothing can be charged right now.</p>}
            <p className="text-[13px] leading-normal text-zinc-400">
              Paid through Razorpay. Your payments are listed under Profile → Plan. See the <Link href="/refunds" className="underline">refund policy</Link>.
            </p>
          </aside>
        </section>
      )}

      <SiteFooter extra={<Link href="/refunds" className="underline">Refund policy</Link>} />
    </div>
  );
}
