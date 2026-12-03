"use client";

import Link from "next/link";
import { useState } from "react";
import { Accent, Kicker, Lede, MAIN, PILL, TAG, Title } from "@/components/admin";
import { toast } from "@/components/toast";
import { api, ApiError, errorText, refreshAll, useApi } from "@/lib/api";
import { setQuery, WithQuery } from "@/lib/query";
import type { ReviewItem, ReviewQueue } from "@/lib/types";

type QueueKind = "reports" | "held";
const flagBg = (flag: string) => (flag === "NO SOURCE FOUND" || flag === "TYPO" ? "#E4E4E7" : "#FF6A2B");

const TABS: [QueueKind, string][] = [["reports", "reported by students"], ["held", "held by the AI check"]];
const STEPS: [string, string, string][] = [
  ["a student reports it", "Any student can flag a question. Once two different students do, it is pulled from new sets straight away.", "#D4FF3F"],
  ["or the AI check holds it", "Every AI-made question is checked against your bank. No match means no student sees it.", "#FF8AD1"],
  ["you decide", "Keep it, fix it or remove it. The AI gives a second opinion, never the final word.", "#B9A6FF"],
  ["it goes back live", "Fixed and approved questions return to mocks and to the AI’s source material.", "#FFFFFF"],
];
const BOX = "flex min-w-0 flex-[1_1_260px] flex-col gap-1.5 rounded-[18px] border-2 border-ink p-3.5";
const KICK = "text-xs font-extrabold tracking-[0.12em]";

const optionLook = (mark?: string) => (!mark ? "bg-white" : mark === "MARKED RIGHT" || mark === "AI ANSWER" ? "bg-lime" : "bg-[#ffe3d6]");

export default function ReviewView() {
  return <WithQuery>{(query) => <Queue key={query.get("tab") ?? ""} start={query.get("tab") === "held" ? "held" : "reports"} />}</WithQuery>;
}

function Queue({ start }: { start: QueueKind }) {
  const [tab, setTab] = useState<QueueKind>(start);
  // The card whose remove button has been tapped once.
  const [sure, setSure] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const { data, mutate } = useApi<ReviewQueue>("/api/admin/review");

  const items: ReviewItem[] = data ? (tab === "reports" ? data.reports : data.held) : [];
  const waiting = (k: QueueKind) => data?.counts[k] ?? 0;
  const left = waiting(tab);
  const word = tab === "reports" ? "reported" : "held";

  async function act(item: ReviewItem, action: "keep" | "approve" | "remove", message: string, link?: { label: string; href: string }) {
    setBusy(item.id);
    try {
      await api(`/api/admin/review/${item.id}`, { body: { action } });
      toast(message, link);
      setSure(null);
      await mutate();
      void refreshAll("/api/admin/");
    } catch (e) {
      const dup = e instanceof ApiError && e.code?.startsWith("duplicate:") ? e.code.slice(10) : null;
      toast(dup ? `#${dup} already asks this. fix that one if needed, then throw this away.` : errorText(e), dup ? { label: "Open it", href: `/admin/questions/new?id=${dup}` } : undefined);
    } finally {
      setBusy(null);
    }
  }

  const keep = (item: ReviewItem) =>
    item.kind === "reports"
      ? act(item, "keep", "reports cleared. it's back in mocks.")
      : act(item, "approve", "approved into the bank.", { label: "See the bank", href: "/admin/questions" });

  function remove(item: ReviewItem) {
    if (sure !== item.id) return setSure(item.id);
    void act(item, "remove", item.kind === "reports" ? "removed from the bank." : "thrown away.");
  }

  async function askAI(item: ReviewItem) {
    setBusy(item.id);
    try {
      await api(`/api/admin/review/${item.id}/opinion`, { method: "POST" });
      await mutate();
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className={`${MAIN} gap-6`}>
      <header className="flex flex-col gap-2.5">
        <Kicker>ADMIN · REVIEW QUEUE</Kicker>
        <Title>the <Accent>verdict</Accent> desk</Title>
        <Lede>Everything here is hidden from students until you decide. Reported questions come from students; held questions are AI-made ones the answer check couldn&apos;t confirm.</Lede>
      </header>

      <div role="group" aria-label="Queue" className="flex flex-wrap gap-2.5">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => { setTab(id); setSure(null); setQuery("tab", id); }}
            className={`inline-flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-full border-[2.5px] border-ink px-5 text-base font-extrabold ${tab === id ? "-rotate-[1.5deg] bg-ink text-white" : "bg-white"}`}
          >
            {label}
            <span className="rounded-full bg-pink px-2.5 py-px text-[13px] font-extrabold text-ink">{data ? waiting(id) : "…"}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <section aria-label={tab === "reports" ? "Reported by students" : "Held by the AI check"} className="flex min-w-0 flex-[3_1_560px] flex-col gap-4">
          {items.map((it) => (
            <article key={it.id} className="anim-in flex flex-col gap-3.5 rounded-[26px] border-[2.5px] border-ink bg-white p-5 shadow-hard">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
                <span className={TAG} style={{ background: flagBg(it.flag) }}>{it.flag}</span>
                <span className="text-[13px] font-bold text-zinc-600">#{it.id} · {it.topic} · {it.origin}</span>
              </div>
              <h2 className="font-display text-2xl leading-[1.2] font-extrabold tracking-[-0.02em]">{it.q}</h2>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-2">
                {it.opts.map((o, i) => (
                  <span key={`${i}-${o}`} className={`flex min-h-11 items-center gap-2.5 rounded-[14px] border-2 border-ink px-3 py-1.5 text-[15px] font-semibold ${optionLook(it.marks[i])}`}>
                    <span className="font-extrabold">{"ABCD"[i]}</span>
                    <span className="flex-1">{o}</span>
                    <span className="text-[11px] font-extrabold tracking-[0.08em]">{it.marks[i]}</span>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <div className={`${BOX} bg-[#ffe3d6]`}>
                  <span className={KICK}>{it.problemKicker}</span>
                  <span className="text-[15px] leading-[1.45] font-bold">{it.problem}</span>
                  <span className="text-[13px] leading-[1.45] font-semibold text-zinc-700">{it.problemMeta}</span>
                </div>
                <div className={`${BOX} bg-cream`}>
                  <span className={KICK}>{it.kind === "reports" ? "AI SECOND OPINION" : "WHAT TO DO"}</span>
                  {it.opinion ? (
                    <span className="text-[15px] leading-[1.45] font-semibold">{it.opinion}</span>
                  ) : (
                    <button type="button" disabled={busy === it.id} onClick={() => askAI(it)} className="min-h-11 cursor-pointer self-start text-[15px] font-extrabold underline underline-offset-[3px] disabled:cursor-wait">
                      {busy === it.id ? "asking…" : "Ask the AI to look at it"}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" disabled={busy === it.id} onClick={() => keep(it)} className={`${PILL} bg-lime`}>{it.kind === "reports" ? "Keep as is, clear reports" : "Approve into the bank"}</button>
                <Link href={it.kind === "reports" ? `/admin/questions/new?id=${it.bankId}&fixing=1` : `/admin/questions/new?id=${it.bankId}`} className={`${PILL} bg-white`}>Edit it</Link>
                <button type="button" disabled={busy === it.id} onClick={() => remove(it)} onBlur={() => setSure(null)} className={`${PILL} ${sure === it.id ? "bg-orange" : ""}`}>
                  {sure === it.id ? "Tap again to confirm" : it.kind === "reports" ? "Remove from bank" : "Throw it away"}
                </button>
              </div>
            </article>
          ))}
          {!data && <p className="rounded-[26px] border-[2.5px] border-dashed border-ink bg-white p-6 text-center font-serif text-[26px] italic" aria-busy="true">loading the queue…</p>}
          {data && left === 0 && <p className="rounded-[26px] border-[2.5px] border-dashed border-ink bg-white p-6 text-center font-serif text-[26px] italic">desk is clear. nothing {word} right now.</p>}
          {left > 0 && (
            <p className="text-sm font-bold text-zinc-700" aria-live="polite">
              {`${left} ${word} question${left === 1 ? "" : "s"} · ${tab === "reports" ? "most reported first" : "oldest first"}`}
            </p>
          )}
        </section>

        <aside aria-labelledby="ad-how" className="flex min-w-0 flex-[2_1_300px] flex-col gap-4 rounded-[26px] bg-ink p-[22px] text-white shadow-[6px_6px_0_#B9A6FF]">
          <h2 id="ad-how" className="font-display text-[26px] font-extrabold tracking-[-0.03em]">how a question lands here</h2>
          <ol className="flex flex-col gap-3.5">
            {STEPS.map(([title, text, bg], i) => (
              <li key={title} className="flex items-start gap-3">
                <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full font-display text-base font-extrabold text-ink" style={{ background: bg }}>{i + 1}</span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-extrabold">{title}</span>
                  <span className="text-sm leading-[1.45] text-zinc-300">{text}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="rounded-[14px] bg-[#1c1c22] px-3.5 py-3 text-sm leading-normal text-zinc-300">Approving a held question adds it to the bank, so the AI can use it as source material next time.</p>
        </aside>
      </div>
    </main>
  );
}
