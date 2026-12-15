"use client";

import { useState } from "react";
import { Accent, CARD, chip, FIELD, H2, Kicker, Lede, MAIN, PILL, Title } from "@/components/admin";
import { toast } from "@/components/toast";
import { api, errorText, refreshAll, useApi } from "@/lib/api";
import type { AIPanel } from "@/lib/types";

type AISettings = AIPanel["settings"];
type Model = AISettings["model"];
type Compared = { topic: string; thin: boolean; results: { tier: Model; questions: { text: string; options: string[]; correct: number; why: string }[]; error: string | null }[] };

const H2_BIG = "font-display text-[30px] font-extrabold tracking-[-0.04em]";
const MIXES: [number, string][] = [[100, "bank only"], [70, "70 bank / 30 AI"], [50, "50 / 50"], [30, "30 bank / 70 AI"]];
const MODELS: [Model, string, string][] = [
  ["opus", "Claude Opus 5.5", "Best questions and trickiest distractors. Start here."],
  ["sonnet", "Claude Sonnet 5.5", "Fast and solid. Worth testing for easy and medium mocks."],
  ["haiku", "Claude Haiku 5.5", "Cheapest by far. Check quality closely before using it."],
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
const rupees = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: n < 10 ? 2 : 0 })}`;
const dayName = (d: string) => new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function AIView() {
  const { data, mutate } = useApi<AIPanel>("/api/admin/ai");
  if (!data) return <main className={MAIN} aria-busy="true" />;
  return <Panel data={data} saved={(next) => mutate(next, { revalidate: false })} />;
}

function Panel({ data, saved }: { data: AIPanel; saved: (next: AIPanel) => unknown }) {
  const ai = data.settings;
  const spend = data.spend;
  // Changes not saved yet. The page shows saved settings with these on top.
  const [draft, setDraft] = useState<Partial<AISettings>>({});
  const [saving, setSaving] = useState(false);
  const [capText, setCapText] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [comparing, setComparing] = useState(false);
  const [compared, setCompared] = useState<Compared | null>(null);
  const form = { ...ai, ...draft };
  const edit = (change: Partial<AISettings>) => setDraft((d) => ({ ...d, ...change }));
  const dirty = Object.entries(draft).some(([k, v]) => ai[k as keyof AISettings] !== v);

  const bank = form.mix;
  const fresh = 100 - bank;
  const used = spend.cap ? Math.min(100, Math.round((spend.used / spend.cap) * 100)) : 100;
  const values = spend.days.map((d) => d.rupees);
  const peak = Math.max(1, ...values);
  const peakDay = spend.days.find((d) => d.rupees === peak && peak > 1);

  async function save() {
    setSaving(true);
    try {
      const next = await api<AIPanel>("/api/admin/ai", { method: "PUT", body: form });
      await saved(next);
      setDraft({});
      setCapText(null);
      void refreshAll("/api/admin/");
      toast("settings saved.");
    } catch (e) {
      toast(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  async function compare(e: React.FormEvent) {
    e.preventDefault();
    if (topic.trim().length < 3) return toast("name a topic to test them on.");
    setComparing(true);
    try {
      setCompared(await api<Compared>("/api/admin/ai/compare", { body: { topic: topic.trim() } }));
    } catch (err) {
      toast(errorText(err));
    } finally {
      setComparing(false);
    }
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
          <span aria-hidden="true" className={`size-3 rounded-full border-2 border-ink ${data.connected ? "bg-lime" : "bg-orange"}`} />
          <span className="flex flex-col gap-0.5">
            <span className="text-[15px] font-extrabold">{data.connected ? "AI Gateway connected" : "AI Gateway not connected"}</span>
            <span className="text-[13px] font-semibold text-zinc-700">
              {data.connected ? "The key stays on the server, never in browsers" : "Set AI_GATEWAY_API_KEY on the server. Until then mocks use the bank only"}
            </span>
          </span>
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
          <p className="text-[15px] font-semibold text-zinc-700">Costs are estimates for one 20-question mock, writing and checking, at today&apos;s gateway prices.{spend.perMock !== null && ` So far this month an AI mock has really cost about ${rupees(spend.perMock)}.`}</p>
        </div>
        <div role="group" aria-label="Claude model" className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-3.5">
          {MODELS.map(([id, name, blurb]) => {
            const cost = rupees(data.estimate[id]);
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
        <form onSubmit={compare} className="flex flex-wrap items-center gap-3 rounded-[20px] border-[2.5px] border-ink bg-lilac px-4 py-3.5">
          <span className="flex-[1_1_300px] text-[15px] leading-[1.45] font-bold">Not sure a cheaper model is good enough? Have all three write three questions on the same topic and compare them side by side. Nothing goes in the bank.</span>
          <input aria-label="Topic to compare on" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Dogra rule" className={`${FIELD} flex-[1_1_200px]`} />
          <button type="submit" disabled={comparing || !data.connected} className={`${PILL} bg-white`}>{comparing ? "writing…" : "Run a comparison"}</button>
        </form>
        {compared && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-3.5" aria-live="polite">
            {compared.results.map((r) => (
              <div key={r.tier} className={`${CARD} flex flex-col gap-3 p-4`}>
                <span className="font-display text-xl font-extrabold">{MODELS.find(([m]) => m === r.tier)?.[1]}</span>
                {r.error && <span className="text-sm font-bold text-[#b3261e]">{r.error}</span>}
                {r.questions.map((q, i) => (
                  <div key={i} className="flex flex-col gap-1.5 border-t-[1.5px] border-zinc-200 pt-2.5">
                    <span className="text-[15px] leading-[1.35] font-bold">{q.text}</span>
                    {q.options.map((o, j) => (
                      <span key={j} className={`rounded-lg border-2 border-ink px-2 py-1 text-[13px] font-semibold ${j === q.correct ? "bg-lime" : "bg-white"}`}>{"ABCD"[j]} · {o}</span>
                    ))}
                    <span className="text-[13px] leading-[1.4] font-semibold text-zinc-600">{q.why}</span>
                  </div>
                ))}
              </div>
            ))}
            {compared.thin && <p className="text-sm font-bold">The bank has little on “{compared.topic}”, so all three wrote mostly from their own knowledge.</p>}
          </div>
        )}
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
              <span className="font-display text-[22px] font-extrabold">{rupees(spend.used)} <span className="text-base text-zinc-600">used this month</span></span>
            </span>
            <span role="img" aria-label={`${used} percent used, warning at ${form.warnAt} percent`} className="relative block h-[18px] overflow-hidden rounded-full border-2 border-ink bg-cream">
              <span className={`anim-grow block h-full ${used >= form.warnAt ? "bg-orange" : "bg-lime"}`} style={{ width: `${used}%` }} />
              <span className="absolute inset-y-0 w-[3px] bg-orange" style={{ left: `${form.warnAt}%` }} />
            </span>
            <label className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
              Cap, in rupees a month
              <input
                type="text"
                inputMode="numeric"
                value={capText ?? String(form.cap)}
                onChange={(e) => {
                  const t = e.target.value.replace(/\D/g, "").slice(0, 7);
                  setCapText(t);
                  if (t) edit({ cap: Number(t) });
                }}
                className={`${FIELD} w-32`}
              />
            </label>
            <span className="text-[13px] font-semibold text-zinc-700">The overview turns orange at {form.warnAt}%. At 100%, what happens is set in the guardrails.</span>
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
          <span className="text-sm font-bold text-zinc-700">{peakDay ? `Peak: ${rupees(peak)} on ${dayName(peakDay.day)}` : "Nothing spent yet"}</span>
        </div>
        <div role="img" aria-label={`Daily AI spend for the last 14 days, between ${Math.min(...values)} and ${Math.max(...values)} rupees`} className="flex h-[180px] items-end gap-1.5 border-b-[2.5px] border-ink pb-0.5">
          {spend.days.map((d, i) => (
            <span
              key={d.day}
              title={`${rupees(d.rupees)} · ${i === spend.days.length - 1 ? "today" : dayName(d.day)}`}
              className={`flex-1 rounded-t-lg border-2 border-b-0 border-ink ${peakDay && d.rupees === peak ? "bg-orange" : i === spend.days.length - 1 ? "bg-ink" : "bg-lime"}`}
              style={{ height: `${Math.max(2, Math.round((d.rupees / peak) * 100))}%` }}
            />
          ))}
        </div>
        <div className="flex justify-between text-[13px] font-bold text-zinc-700"><span>14 days ago</span><span>today</span></div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {dirty && <span className="mr-auto text-sm font-extrabold" aria-live="polite">you have unsaved changes</span>}
        <button type="button" disabled={!dirty || saving} onClick={() => { setDraft({}); setCapText(null); toast("back to the saved settings."); }} className={PILL}>Discard changes</button>
        <button type="button" disabled={!dirty || saving} onClick={save} className={`${PILL} min-h-[52px] bg-lime px-[26px] text-base shadow-[4px_4px_0_#0B0B0F]`}>Save settings</button>
      </div>
    </main>
  );
}
