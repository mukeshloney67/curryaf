"use client";

import { useState } from "react";
import { Accent, CARD, Kicker, Lede, MAIN, PILL, TAG, Title, chip } from "@/components/admin";
import { toast } from "@/components/toast";
import { ago } from "@/lib/admin";
import { api, errorText, refreshAll, useApi } from "@/lib/api";
import type { Messages } from "@/lib/types";

export default function MessagesView() {
  const [all, setAll] = useState(false);
  const { data, mutate } = useApi<Messages>(`/api/admin/messages${all ? "?all=1" : ""}`);
  const [busy, setBusy] = useState<string | null>(null);

  async function mark(id: string, handled: boolean) {
    setBusy(id);
    try {
      await api(`/api/admin/messages/${id}`, { method: "PUT", body: { handled } });
      await mutate();
      void refreshAll("/api/admin/messages");
      toast(handled ? "marked as handled." : "back in the open list.");
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className={`${MAIN} gap-6`}>
      <header className="flex flex-col gap-2.5">
        <Kicker>ADMIN · MESSAGES</Kicker>
        <Title>the <Accent>inbox</Accent></Title>
        <Lede>What students and visitors sent through the contact form on the About page. Reply from your own email or phone, then mark it handled.</Lede>
      </header>
      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!all} onClick={() => setAll(false)} className={chip(!all)}>open · {data?.open ?? "…"}</button>
        <button type="button" aria-pressed={all} onClick={() => setAll(true)} className={chip(all)}>everything</button>
      </div>
      <section aria-label="Messages" className="flex flex-col gap-3">
        {!data && <p className="font-serif text-2xl italic" aria-busy="true">loading…</p>}
        {data?.messages.length === 0 && <p className="rounded-3xl border-[2.5px] border-dashed border-ink bg-white p-6 text-center font-serif text-[26px] italic">inbox zero. nothing waiting.</p>}
        {data?.messages.map((m) => (
          <article key={m.id} className={`${CARD} flex flex-col gap-2.5 p-[18px] ${m.handledAt ? "opacity-60" : ""}`}>
            <span className="flex flex-wrap items-center gap-2">
              <span className={`${TAG} bg-lime`}>{m.topic}</span>
              <span className="text-[13px] font-bold text-zinc-600">{ago(String(m.createdAt))}{m.userId ? " · signed-in student" : ""}</span>
            </span>
            <span className="text-base font-extrabold break-words">{m.name} · <span className="font-bold">{m.contact}</span></span>
            <p className="text-[15px] leading-normal font-semibold whitespace-pre-wrap break-words text-zinc-800">{m.message}</p>
            <span>
              <button type="button" disabled={busy === m.id} onClick={() => mark(m.id, !m.handledAt)} className={`${PILL} min-h-11 ${m.handledAt ? "bg-white" : "bg-lime"}`}>
                {m.handledAt ? "Reopen" : "Mark handled"}
              </button>
            </span>
          </article>
        ))}
      </section>
    </main>
  );
}
