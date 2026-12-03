"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteFooter, SiteNav } from "@/components/site";
import { ArrowCircle, Chinu } from "@/components/ui";
import { planCompare, planFeatures, PRICING_FAQ } from "@/data/plans";
import { planName, priceText, usePlan, usePublic } from "@/lib/user";

type Period = "month" | "year";

function Tick({ color = "#0B0B0F" }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0">
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

function FeatureList({ items, tick }: { items: string[]; tick?: string }) {
  return (
    <ul className="flex flex-col gap-2.5 text-[15px] font-semibold">
      {items.map((f) => (
        <li key={f} className="flex items-start gap-2.5">
          <Tick color={tick} />
          {f}
        </li>
      ))}
    </ul>
  );
}

export default function PricingView() {
  const [period, setPeriod] = useState<Period>("month");
  const [open, setOpen] = useState(0);
  const yearly = period === "year";
  const [plan] = usePlan();
  const info = usePublic();
  const features = planFeatures(info);
  const compare = planCompare(info);
  const month = info?.prices.pro_month ?? null;
  const year = info?.prices.pro_year ?? null;
  const yearSave = month && year ? Math.round((1 - year / (month * 12)) * 100) : 0;

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav active="Pricing" />

      <header className="relative overflow-hidden border-b-[3px] border-ink bg-lime">
        <div className="page-wrap relative flex flex-wrap items-end justify-between gap-[30px] pt-[50px] pb-[60px]">
          <h1 className="flex flex-col">
            <span className="font-display text-[clamp(110px,16vw,250px)] leading-[0.78] font-extrabold tracking-[-0.08em]">pricing</span>
            <span className="mt-2.5 font-serif text-[clamp(36px,4.6vw,70px)] leading-none font-normal italic">that respects a student budget.</span>
          </h1>
          <div className="flex flex-col items-end gap-3.5">
            <Chinu width={96} mood="big" className="anim-wiggle" />
            <div role="group" aria-label="Billing period" className="flex gap-1.5 rounded-full border-[3px] border-ink bg-white p-[5px] shadow-[4px_4px_0_#0B0B0F]">
              {([["month", "monthly"], ["year", yearSave > 0 ? `yearly · save ${yearSave}%` : "yearly"]] as const).map(([id, label]) => {
                const on = period === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPeriod(id)}
                    aria-pressed={on}
                    className={`min-h-11 cursor-pointer rounded-full px-[18px] text-[15px] font-extrabold ${on ? "bg-ink text-lime" : "bg-transparent text-ink"}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <section className="page-wrap pt-[70px] pb-10">
        <div className="flex flex-wrap items-stretch gap-6">
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-[34px] border-[3px] border-ink bg-white p-[30px] shadow-hard">
            <span className="self-start rounded-full border-2 border-ink bg-cream px-3 py-1 text-xs font-extrabold tracking-[0.1em]">FOR EVERYONE</span>
            <h2 className="font-display text-[44px] leading-none font-extrabold tracking-[-0.05em]">Free</h2>
            <span className="flex items-baseline gap-1.5">
              <span className="font-display text-[64px] leading-none font-extrabold tracking-[-0.06em]">₹0</span>
              <span className="font-serif text-2xl italic">no card needed</span>
            </span>
            <FeatureList items={features.free} />
            <Link href="/signup" className="mt-auto flex min-h-14 items-center justify-center rounded-full border-[3px] border-ink font-display text-[19px] font-extrabold">
              start free
            </Link>
          </div>

          <div className="relative flex min-w-0 flex-[1_1_320px] -rotate-1 flex-col gap-4 rounded-[34px] border-[3px] border-ink bg-ink px-[30px] pt-[34px] pb-[30px] text-white shadow-[8px_8px_0_#FF8AD1]">
            <span className="absolute -top-[18px] right-6 rotate-6 rounded-full border-[3px] border-ink bg-pink px-3.5 py-1 font-display text-[17px] font-extrabold text-ink">most picked</span>
            <span className="self-start rounded-full bg-lime px-3 py-1 text-xs font-extrabold tracking-[0.1em] text-ink">FOR SERIOUS ASPIRANTS</span>
            <h2 className="font-display text-[44px] leading-none font-extrabold tracking-[-0.05em]">Pro</h2>
            <span className="flex flex-wrap items-baseline gap-1.5">
              <span className="font-display text-[52px] leading-none font-extrabold tracking-[-0.05em] text-lime">{priceText(yearly ? year : month)}</span>
              <span className="font-serif text-2xl italic">{yearly ? "/ year" : "/ month"}</span>
            </span>
            {yearly && yearSave > 0 && <span className="self-start rounded-full bg-orange px-3 py-1 text-[13px] font-extrabold text-ink">save {yearSave}% vs monthly</span>}
            <ul className="flex flex-col gap-2.5 text-[15px] font-semibold">
              <li className="font-extrabold text-lime">Everything in Free, plus:</li>
              {features.pro.map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <Tick color="#D4FF3F" />
                  {f}
                </li>
              ))}
            </ul>
            <Link href={plan.tier === "pro" ? "/profile?tab=plan" : `/checkout?plan=pro&billing=${period}`} className="mt-auto flex min-h-[60px] items-center justify-between rounded-full bg-lime pr-2 pl-6 font-display text-xl font-extrabold text-ink">
              {plan.tier === "pro" ? "you're on Pro ✓" : "go Pro"} <ArrowCircle size={44} />
            </Link>
          </div>

          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-[34px] border-[3px] border-ink bg-lilac p-[30px] shadow-hard">
            <span className="self-start rounded-full border-2 border-ink bg-white px-3 py-1 text-xs font-extrabold tracking-[0.1em]">ONE EXAM, ALL IN</span>
            <h2 className="font-display text-[44px] leading-none font-extrabold tracking-[-0.05em]">Exam pack</h2>
            <span className="flex flex-wrap items-baseline gap-1.5">
              <span className="font-display text-[52px] leading-none font-extrabold tracking-[-0.05em]">{priceText(info?.prices.pack)}</span>
              <span className="font-serif text-2xl italic">one-time</span>
            </span>
            <FeatureList items={features.pack} />
            <Link href={plan.tier === "pack" ? "/profile?tab=plan" : "/checkout?plan=pack"} className="mt-auto flex min-h-14 items-center justify-center rounded-full bg-ink px-4 text-center font-display text-[19px] font-extrabold text-white">
              {plan.tier === "pack" ? `your ${planName(plan)} ✓` : "pick my exam"}
            </Link>
          </div>
        </div>

        <div className="mt-[34px] flex flex-wrap justify-center gap-3 text-sm font-bold">
          {["pay with UPI, cards or net banking", "no auto-renew, nothing to cancel", "secure checkout by Razorpay"].map((t) => (
            <span key={t} className="rounded-full border-2 border-ink bg-white px-4 py-2">{t}</span>
          ))}
        </div>
      </section>

      <section className="page-wrap pt-10 pb-[60px]">
        <h2 className="mb-6 font-display text-[clamp(40px,5vw,72px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
          the <span className="font-serif font-normal tracking-[-0.01em] italic">side-by-side</span>
        </h2>
        <div className="overflow-x-auto rounded-[30px] border-[3px] border-ink bg-white">
          <table className="w-full min-w-[640px] border-collapse text-[15px] [&_td]:border-b-[1.5px] [&_td]:border-[#E4E0D5] [&_td]:px-4 [&_td]:py-3.5 [&_td]:text-center [&_th]:border-b-[1.5px] [&_th]:border-[#E4E0D5] [&_th]:px-4 [&_th]:py-3.5 [&_th]:text-center [&_th:first-child]:text-left">
            <thead>
              <tr className="bg-cream">
                <th scope="col" className="text-[13px] font-extrabold tracking-[0.1em]">FEATURE</th>
                <th scope="col" className="font-display text-xl font-extrabold">Free</th>
                <th scope="col" className="bg-ink font-display text-xl font-extrabold text-lime">Pro</th>
                <th scope="col" className="font-display text-xl font-extrabold">Exam pack</th>
              </tr>
            </thead>
            <tbody>
              {compare.map(([name, free, pro, pack]) => (
                <tr key={name}>
                  <th scope="row" className="font-bold">{name}</th>
                  <td className="font-bold">{free}</td>
                  <td className="bg-[#FAFFE6] font-extrabold">{pro}</td>
                  <td className="font-bold">{pack}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-ink text-white">
        <div className="mx-auto max-w-[960px] px-[clamp(16px,4vw,48px)] py-[90px]">
          <h2 className="mb-[30px] font-display text-[clamp(48px,6vw,88px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
            questions? <span className="font-serif font-normal tracking-[-0.01em] text-lime italic">fair.</span>
          </h2>
          <div className="flex flex-col gap-3">
            {PRICING_FAQ.map(([q, a], i) => {
              const isOpen = open === i;
              return (
                <div key={q} className={`rounded-[22px] border-2 ${isOpen ? "border-lime bg-zinc-900" : "border-zinc-700 bg-transparent"}`}>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-[22px] py-5 text-left text-[19px] font-extrabold"
                  >
                    {q}
                    <span
                      aria-hidden="true"
                      className={`flex size-9 shrink-0 items-center justify-center rounded-full text-2xl font-extrabold transition-transform duration-200 ${isOpen ? "rotate-45 bg-lime text-ink" : "bg-zinc-800 text-white"}`}
                    >
                      +
                    </span>
                  </button>
                  {isOpen && <p className="px-[22px] pb-[22px] text-base leading-relaxed">{a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-t-[3px] border-ink bg-pink">
        <div className="page-wrap flex flex-wrap items-center justify-between gap-6 py-20">
          <h2 className="max-w-[760px] font-display text-[clamp(48px,6vw,92px)] leading-[0.92] font-extrabold tracking-[-0.05em]">
            try free first. <span className="font-serif font-normal tracking-[-0.01em] italic">upgrade when it clicks.</span>
          </h2>
          <Link href="/signup" className="flex h-[68px] items-center gap-3.5 rounded-full bg-ink pr-[9px] pl-[26px] font-display text-[22px] font-extrabold text-white shadow-[6px_6px_0_#D4FF3F]">
            start free <ArrowCircle size={50} bg="#D4FF3F" color="#0B0B0F" />
          </Link>
        </div>
      </section>

      <SiteFooter extra={<Link href="/refunds" className="underline">Refund policy</Link>} />
    </div>
  );
}
