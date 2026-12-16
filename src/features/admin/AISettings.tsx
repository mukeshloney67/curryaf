"use client";

import { useState } from "react";
import { toast } from "@/design/overlay";
import { Button, ProgressBar, Switch } from "@/design/ui";
import { api, errorText, useApi } from "@/lib/api";
import { Loadable } from "../app/Loadable";
import { AdminTitle, Panel } from "./AdminShell";
import { Columns, shortDay } from "./Columns";
import type { AIPage } from "./types";

type Tier = "opus" | "sonnet" | "haiku";
const TIER_LABEL: Record<Tier, string> = { haiku: "Haiku (fast, cheapest)", sonnet: "Sonnet (balanced)", opus: "Opus (best, priciest)" };
const JOB_LABEL: Record<string, string> = { conversation: "Conversations", "speaking-feedback": "Speaking feedback", "lesson-draft": "Lesson drafts" };
const rupees = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function Form({ d, onSaved }: { d: AIPage; onSaved: (n: AIPage) => void }) {
  const [s, setS] = useState(d.settings);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof s>(k: K) => (v: (typeof s)[K]) => setS((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(s) !== JSON.stringify(d.settings);
  const save = async () => {
    setBusy(true);
    try {
      const next = await api<AIPage>("/api/admin/ai", { method: "PUT", body: s });
      toast("AI settings saved", { icon: "check", tone: "good" });
      onSaved(next);
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const model = (k: "chatModel" | "feedbackModel" | "draftModel", label: string) => (
    <label key={k} className="flex items-center justify-between gap-4 py-3">
      <span className="text-[15px] font-semibold">{label}</span>
      <select value={s[k]} onChange={(e) => set(k)(e.target.value as Tier)} className="min-h-10 rounded-xl bg-white px-3 text-[14px] ring-1 ring-night/15">
        {(["haiku", "sonnet", "opus"] as Tier[]).map((t) => (
          <option key={t} value={t}>
            {TIER_LABEL[t]} · about {rupees(d.perCall[t])} a call
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <Panel title="What uses AI">
        <div className="divide-y divide-night/[0.06]">
          <Switch checked={s.conversations} onChange={set("conversations")} label="Conversation partner" description="Claude plays the partner and coaches each reply. Off: the scenario's script plays it." />
          <Switch checked={s.feedback} onChange={set("feedback")} label="Speaking feedback" description="Claude writes free-talk feedback. Off: a quick check of pace, filler words and local swaps." />
          <Switch checked={s.drafting} onChange={set("drafting")} label="Lesson drafting" description="Admins can draft lesson steps from the library." />
        </div>
      </Panel>
      <Panel title="Models">
        <div className="divide-y divide-night/[0.06]">
          {model("chatModel", "Conversations")}
          {model("feedbackModel", "Speaking feedback")}
          {model("draftModel", "Lesson drafts")}
        </div>
        <p className="mt-2 text-[13px] text-mute">Per-call costs are rough, for a typical request. Learners make many conversation calls, so those add up fastest.</p>
      </Panel>
      <Panel title="Monthly budget" className="xl:col-span-2">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Cap (₹ a month)</span>
            <input type="number" min={0} value={s.cap} onChange={(e) => set("cap")(Math.max(0, Math.round(Number(e.target.value))))} className="min-h-11 rounded-xl bg-white px-3 ring-1 ring-night/15 outline-none focus:ring-2 focus:ring-night" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Warn at (% of the cap)</span>
            <input type="number" min={10} max={100} value={s.warnAt} onChange={(e) => set("warnAt")(Math.min(100, Math.max(10, Math.round(Number(e.target.value)))))} className="min-h-11 rounded-xl bg-white px-3 ring-1 ring-night/15 outline-none focus:ring-2 focus:ring-night" />
          </label>
        </div>
        <Switch checked={s.pauseAtCap} onChange={set("pauseAtCap")} label="Pause AI at the cap" description="Learners fall back to scripts and quick feedback until next month. Off: AI keeps running past the cap." />
        <div className="mt-3 flex items-center gap-3">
          <Button variant="primary" icon="check" onClick={save} disabled={!dirty || busy}>
            {busy ? "Saving…" : "Save settings"}
          </Button>
          {dirty && <span className="text-[14px] text-mute">Unsaved changes</span>}
        </div>
      </Panel>
    </div>
  );
}

function Page({ d: initial }: { d: AIPage }) {
  const [d, setD] = useState(initial);
  const pct = d.settings.cap ? Math.min(1, d.spent / d.settings.cap) : 0;
  return (
    <div>
      <AdminTitle title="AI" sub="Claude, through Vercel AI Gateway. Every call is logged with its cost, and the monthly cap protects the budget." />
      {!d.connected && (
        <p className="mb-5 rounded-2xl bg-warn-tint p-4 text-[15px] text-[#7a4900]">
          AI isn&apos;t connected. Add <code className="font-mono text-[13px]">AI_GATEWAY_API_KEY</code> (or deploy on Vercel, which signs in automatically). Until then, conversations use their scripts and feedback uses the quick check.
        </p>
      )}
      <div className="mb-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Panel title="This month">
          <p className="display-tight text-[36px] tabular">{rupees(d.spent)}</p>
          <p className="text-[14px] text-mute">of a {rupees(d.settings.cap)} cap</p>
          <ProgressBar value={pct} className="mt-3" color={pct >= d.settings.warnAt / 100 ? "bg-warn" : "bg-aura"} label="Share of the monthly cap used" />
          {d.jobs.length > 0 ? (
            <table className="mt-5 w-full text-left text-[14px]">
              <thead>
                <tr className="border-b border-night/10 text-mute">
                  <th className="py-1.5 font-semibold">Job</th>
                  <th className="py-1.5 text-right font-semibold">Calls</th>
                  <th className="py-1.5 text-right font-semibold">Failed</th>
                  <th className="py-1.5 text-right font-semibold">Cost</th>
                </tr>
              </thead>
              <tbody>
                {d.jobs.map((j) => (
                  <tr key={j.job} className="border-b border-night/[0.05] last:border-0">
                    <td className="py-1.5">{JOB_LABEL[j.job] ?? j.job}</td>
                    <td className="py-1.5 text-right tabular">{j.calls.toLocaleString("en-IN")}</td>
                    <td className="py-1.5 text-right tabular">{j.failed}</td>
                    <td className="py-1.5 text-right tabular">{rupees(j.rupees)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mt-5 text-[14px] text-mute">No AI calls yet this month.</p>
          )}
        </Panel>
        <Panel title="Spend each day">
          <Columns data={d.days.map((x) => ({ key: x.day, label: shortDay(x.day), value: x.rupees }))} label="Rupees spent" format={(n) => rupees(n)} />
        </Panel>
      </div>
      <Form key={JSON.stringify(d.settings)} d={d} onSaved={setD} />
    </div>
  );
}

export function AISettingsPage() {
  const { data, error, mutate } = useApi<AIPage>("/api/admin/ai");
  return (
    <Loadable data={data} error={error} retry={() => mutate()}>
      {(d) => <Page d={d} />}
    </Loadable>
  );
}
