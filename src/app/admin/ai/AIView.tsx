"use client";

import { useState } from "react";
import { Accent, CARD, chip, H2, Kicker, Lede, MAIN, PILL, Title } from "@/components/admin";
import { toast } from "@/components/toast";
import { SPEND, type AISettings, type Model } from "@/data/admin";
import { useAdmin } from "@/lib/admin";

const H2_BIG = "font-display text-[30px] font-extrabold tracking-[-0.04em]";
const MIXES: [number, string][] = [[100, "bank only"], [70, "70 bank / 30 AI"], [50, "50 / 50"], [30, "30 bank / 70 AI"]];
const MODELS: [Model, string, string, string][] = [
  ["opus", "Claude Opus 5.5", "Best questions and trickiest distractors. Start here.", "₹17"],
  ["sonnet", "Claude Sonnet 5.5", "Fast and solid. Worth testing for easy and medium mocks.", "₹9"],
  ["haiku", "Claude Haiku 5.5", "Cheapest by far. Check quality closely before using it.", "₹0.50"],
];
const LIMITS: { key: "free" | "pro" | "maxQs"; label: string; hint: string; step: number; min: number; max: number }[] = [
  { key: "free", label: "AI mocks a day, free students", hint: "Bank-only mocks stay unlimited.", step: 1, min: 0, max: 10 },
  { key: "pro", label: "AI mocks a day, Pro students", hint: "Stops one account from draining the budget.", step: 5, min: 5, max: 100 },
  { key: "maxQs", label: "Most questions in one AI mock", hint: "Matches the 60-question cap on the builder.", step: 10, min: 10, max: 60 },
];
const GUARDS: { key: "checker" | "hold" | "dupes" | "pauseAtCap" | null; label: string; hint: string }[] = [
  { key: null, label: "Write only from my bank material", hint: "The AI gets your questions and notes on the topic with every request and may not invent facts outside them." },
  { key: "checker", label: "Check every answer before students see it", hint: "A second pass matches each answer to your material." },
  { key: "hold", label: "Hold what the check can’t confirm", hint: "Unconfirmed questions go to the review queue instead of a mock." },
  { key: "dupes", label: "Skip near-copies of existing questions", hint: "Keeps fresh questions actually fresh." },
  { key: "pauseAtCap", label: "At the budget cap, switch to bank-only mocks", hint: "Off means AI mocks keep running past the cap." },
];

const STEP_BTN = "size-11 cursor-pointer rounded-full border-[2.5px] border-ink text-xl font-extrabold disabled:cursor-default disabled:opacity-40";
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const peak = Math.max(...SPEND.days);

export default function AIView() {
  const { ai, setAI, addLog } = useAdmin();
  // Changes not saved yet. The page shows saved settings with these on top.
  const [draft, setDraft] = useState<Partial<AISettings>>({});
  const form = { ...ai, ...draft };
  const edit = (change: Partial<AISettings>) => setDraft((d) => ({ ...d, ...change }));
  const dirty = Object.entries(draft).some(([k, v]) => ai[k as keyof AISettings] !== v);

  const bank = form.mix;
  const fresh = 100 - bank;
  const used = Math.round((SPEND.used / SPEND.cap) * 100);

  function save() {
    setAI(form);
    setDraft({});
    addLog("You changed the AI settings.", "#B9A6FF");
    toast("settings saved.");
  }

  return (
    <main className={`${MAIN} gap-6`}>
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <Kicker>ADMIN · AI &amp; LIMITS</Kicker>
          <Title>the <Accent>engine</Accent> room</Title>
          <Lede>How mocks are mixed, which Claude model writes the questions, and how much it is allowed to spend.</Lede>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 rounded-[18px] border-[2.5px] border-ink bg-white px-3.5 py-2.5">
          <span aria-hidden="true" className="size-3 rounded-full border-2 border-ink bg-orange" />
          <span className="flex flex-col gap-0.5">
            <span className="text-[15px] font-extrabold">API key not connected yet</span>
            <span className="text-[13px] font-semibold text-zinc-700">It will be kept on the server, never sent to browsers</span>
          </span>
          <button type="button" onClick={() => toast("keys get added on the server. that part isn't built yet.")} className="min-h-11 cursor-pointer rounded-xl border-2 border-ink bg-white px-3.5 text-[13px] font-extrabold">Add key</button>
        </div>
      </header>

      <section aria-labelledby="ai-mix" className={`${CARD} flex flex-col gap-4 p-[22px]`}>
        <div className="flex flex-col gap-1">
          <h2 id="ai-mix" className={H2_BIG}>the mock mix</h2>
          <p className="text-[15px] font-semibold text-zinc-700">In every weak-spot mock, how many questions come straight from your bank and how many the AI writes fresh.</p>
        </div>
        <div role="group" aria-label="Mix" className="flex flex-wrap gap-2">
          {MIXES.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={form.mix === v} onClick={() => edit({ mix: v })} className={`${chip(form.mix === v)} min-h-[46px] px-4`}>{label}</button>
          ))}
        </div>
        <div role="img" aria-label={`${bank} percent bank questions, ${fresh} percent AI-written`} className="flex h-[54px] overflow-hidden rounded-[18px] border-[2.5px] border-ink text-[15px] font-extrabold">
          <span className="flex min-w-0 items-center justify-center overflow-hidden bg-lime px-1 whitespace-nowrap transition-[flex-grow] duration-300" style={{ flex: `${bank} 1 0` }}>{bank}% from your bank</span>
          {fresh > 0 && (
            <span className="flex min-w-0 items-center justify-center overflow-hidden border-l-[2.5px] border-ink bg-pink px-1 whitespace-nowrap transition-[flex-grow] duration-300" style={{ flex: `${fresh} 1 0` }}>{fresh}% fresh from AI</span>
          )}
        </div>
        <p className="text-sm font-semibold text-zinc-700">If a topic has too few bank questions, the AI fills the gap. If the AI is paused, mocks use bank questions only.</p>
      </section>

      <section aria-labelledby="ai-model" className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1">
          <h2 id="ai-model" className={H2_BIG}>who writes the questions</h2>
          <p className="text-[15px] font-semibold text-zinc-700">Costs are rough estimates for one 20-question mock and will be replaced by real numbers once mocks run.</p>
        </div>
        <div role="group" aria-label="Claude model" className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-3.5">
          {MODELS.map(([id, name, blurb, cost]) => {
            const on = form.model === id;
            return (
              <button key={id} type="button" aria-pressed={on} onClick={() => edit({ model: id })} className={`flex cursor-pointer flex-col items-start gap-2.5 rounded-3xl border-[2.5px] border-ink p-[18px] text-left ${on ? "-rotate-[0.6deg] bg-lime shadow-hard" : "bg-white"}`}>
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="font-display text-[22px] font-extrabold tracking-[-0.03em]">{name}</span>
                  <span aria-hidden="true" className={`size-[26px] shrink-0 rounded-full border-[2.5px] border-ink ${on ? "bg-ink shadow-[inset_0_0_0_4px_#D4FF3F]" : "bg-white"}`} />
                </span>
                <span className="text-sm font-bold">{blurb}</span>
                <span className="mt-auto flex items-baseline gap-1.5">
                  <span className="font-display text-[34px] font-extrabold tracking-[-0.04em]">{cost}</span>
                  <span className="text-[13px] font-bold">per mock, about</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3 rounded-[20px] border-[2.5px] border-ink bg-lilac px-4 py-3.5">
          <span className="flex-[1_1_300px] text-[15px] leading-[1.45] font-bold">Not sure a cheaper model is good enough? Have all three write questions on the same 5 topics and compare them side by side before switching.</span>
          <button type="button" onClick={() => toast("the comparison runs once the AI is connected.")} className={`${PILL} bg-white`}>Run a comparison</button>
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-6">
        <section aria-labelledby="ai-limits" className={`${CARD} flex min-w-0 flex-[1_1_380px] flex-col gap-4 p-[22px]`}>
          <h2 id="ai-limits" className={H2}>limits</h2>
          {LIMITS.map((l) => (
            <div key={l.key} className="flex flex-wrap items-center justify-between gap-2.5 border-b-[1.5px] border-zinc-200 pb-3.5">
              <span className="flex flex-[1_1_200px] flex-col gap-0.5">
                <span className="text-base font-extrabold">{l.label}</span>
                <span className="text-[13px] font-semibold text-zinc-700">{l.hint}</span>
              </span>
              <span className="flex items-center gap-2">
                <button type="button" aria-label={`Lower: ${l.label}`} disabled={form[l.key] <= l.min} onClick={() => edit({ [l.key]: Math.max(l.min, form[l.key] - l.step) })} className={`${STEP_BTN} bg-white`}>−</button>
                <output className="min-w-16 text-center font-display text-[28px] font-extrabold tracking-[-0.03em]">{form[l.key]}</output>
                <button type="button" aria-label={`Raise: ${l.label}`} disabled={form[l.key] >= l.max} onClick={() => edit({ [l.key]: Math.min(l.max, form[l.key] + l.step) })} className={`${STEP_BTN} bg-lime`}>+</button>
              </span>
            </div>
          ))}
          <div className="flex flex-col gap-2.5">
            <span className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-base font-extrabold">Monthly AI budget</span>
              <span className="font-display text-[22px] font-extrabold">{rupees(SPEND.used)} <span className="text-base text-zinc-600">of {rupees(SPEND.cap)}</span></span>
            </span>
            <span role="img" aria-label={`${used} percent used, warning at ${SPEND.warnAt} percent`} className="relative block h-[18px] overflow-hidden rounded-full border-2 border-ink bg-cream">
              <span className="anim-grow block h-full bg-lime" style={{ width: `${used}%` }} />
              <span className="absolute inset-y-0 w-[3px] bg-orange" style={{ left: `${SPEND.warnAt}%` }} />
            </span>
            <span className="text-[13px] font-semibold text-zinc-700">You get an email at {SPEND.warnAt}%. At 100%, what happens is set in the guardrails.</span>
          </div>
        </section>

        <section aria-labelledby="ai-safety" className="flex min-w-0 flex-[1_1_380px] flex-col gap-3 rounded-[26px] bg-ink p-[22px] text-white shadow-[6px_6px_0_#FF8AD1]">
          <h2 id="ai-safety" className={H2}>guardrails</h2>
          {GUARDS.map((g) => {
            const locked = g.key === null;
            const on = g.key === null || form[g.key];
            return (
              <button
                key={g.label}
                type="button"
                role="switch"
                aria-checked={on}
                aria-disabled={locked}
                onClick={() => { if (g.key) edit({ [g.key]: !on }); }}
                className={`flex min-h-[60px] items-center gap-3.5 rounded-2xl border-2 border-zinc-700 bg-[#1c1c22] px-3 py-2.5 text-left ${locked ? "cursor-default" : "cursor-pointer"}`}
              >
                <span aria-hidden="true" className={`flex h-[30px] w-[52px] shrink-0 items-center rounded-full border-[2.5px] border-white p-0.5 ${on ? "justify-end bg-lime" : "justify-start bg-zinc-700"}`}>
                  <span className="size-5 rounded-full bg-ink" />
                </span>
                <span className="flex flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-extrabold">{g.label}</span>
                  <span className="text-[13px] leading-[1.4] text-zinc-300">{g.hint}</span>
                </span>
                {locked && <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold tracking-[0.08em] text-ink">ALWAYS ON</span>}
              </button>
            );
          })}
        </section>
      </div>

      <section aria-labelledby="ai-spend" className={`${CARD} flex flex-col gap-3.5 p-[22px]`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2.5">
          <h2 id="ai-spend" className={H2}>spend, last 14 days</h2>
          <span className="text-sm font-bold text-zinc-700">Peak: {rupees(peak)} on the day before the Patwari exam</span>
        </div>
        <div role="img" aria-label={`Daily AI spend for the last 14 days, between ${Math.min(...SPEND.days)} and ${peak} rupees, highest the day before the Patwari exam`} className="flex h-[180px] items-end gap-1.5 border-b-[2.5px] border-ink pb-0.5">
          {SPEND.days.map((v, i) => (
            <span
              key={i}
              title={`${rupees(v)} · ${i === SPEND.days.length - 1 ? "today" : `${SPEND.days.length - 1 - i} days ago`}`}
              className={`flex-1 rounded-t-lg border-2 border-b-0 border-ink ${v === peak ? "bg-orange" : i === SPEND.days.length - 1 ? "bg-ink" : "bg-lime"}`}
              style={{ height: `${Math.round((v / peak) * 100)}%` }}
            />
          ))}
        </div>
        <div className="flex justify-between text-[13px] font-bold text-zinc-700"><span>14 days ago</span><span>today</span></div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {dirty && <span className="mr-auto text-sm font-extrabold" aria-live="polite">you have unsaved changes</span>}
        <button type="button" disabled={!dirty} onClick={() => { setDraft({}); toast("back to the saved settings."); }} className={PILL}>Discard changes</button>
        <button type="button" disabled={!dirty} onClick={save} className={`${PILL} min-h-[52px] bg-lime px-[26px] text-base shadow-[4px_4px_0_#0B0B0F]`}>Save settings</button>
      </div>
    </main>
  );
}
