"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteFooter, SiteNav } from "@/components/site";
import { toast } from "@/components/toast";
import { ArrowCircle, Chinu, Grain, Marquee } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useMe } from "@/lib/user";

type Topic = "mistake" | "bug" | "coaching" | "other";

const VALUES: [title: string, text: string, cls: string][] = [
  ["no boring PDFs", "Short questions, short explanations. That's the whole format.", "bg-lime"],
  ["checked by humans", "Every fact is checked against an official source before it goes live.", "bg-pink rotate-1"],
  ["works on 2G", "Built for the network you actually have, not the one in the ads.", "bg-white -rotate-1"],
  ["fair for every district", "The league ranks by average effort, so small districts win too.", "bg-lilac"],
];

const STEPS: [n: string, title: string, text: string, cls: string][] = [
  ["01", "collect", "From official sources: PIB, JKSSB notifications and J&K government releases.", "bg-white"],
  ["02", "draft", "Turned into a question, four options and a short why.", "bg-lime rotate-1"],
  ["03", "fact-check", "A second person checks every fact against the source before it goes live.", "bg-pink"],
  ["04", "ship & fix", "Published in the daily drop. Reports from students get fixed fast.", "bg-lilac rotate-1"],
];

const TOPICS: [Topic, string, string, string][] = [
  ["mistake", "report a mistake", "which question, and what's wrong?", "Paste the question and tell us the right answer plus a source if you have one."],
  ["bug", "something broke", "what broke?", "What were you doing, and what happened instead?"],
  ["coaching", "coaching / partnership", "tell us about your centre", "Name, city, how many students, and what you have in mind."],
  ["other", "something else", "your message", "Anything goes."],
];

/**
 * Public ways to reach CurryAF, shown beside the form, e.g. ["EMAIL", "hello@example.com", "mailto:hello@example.com"].
 * Hidden while empty: messages from the form land in the admin panel under Messages either way.
 */
const CHANNELS: [label: string, value: string, href?: string][] = [];

const FIELD = "rounded-2xl border-[2.5px] border-ink px-3.5 py-3 text-base font-semibold focus:border-electric focus:shadow-[0_0_0_4px_rgba(47,91,255,0.2)] focus:outline-none";

export default function AboutView() {
  const [topic, setTopic] = useState<Topic>("mistake");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const { signedIn } = useMe();
  const cur = TOPICS.find((t) => t[0] === topic)!;

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    const f = new FormData(e.currentTarget);
    setSending(true);
    try {
      await api("/api/contact", { body: { name: f.get("name"), contact: f.get("contact"), topic: cur[1], message } });
      setSent(true);
      setMessage("");
    } catch (err) {
      toast(errorText(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="overflow-x-hidden bg-cream text-ink">
      <SiteNav />

      <header className="relative overflow-hidden border-b-[3px] border-ink bg-orange">
        <Grain id="grain-about" opacity={0.2} />
        <div className="page-wrap relative flex flex-wrap items-end justify-between gap-10 pt-11 pb-[60px]">
          <div className="flex min-w-0 flex-[1_1_600px] flex-col">
            <span className="font-serif text-[clamp(48px,5.6vw,84px)] leading-[0.92] italic">we&apos;re</span>
            <h1 className="-ml-[0.03em] flex flex-col font-display text-[clamp(130px,16vw,250px)] leading-[0.78] font-extrabold tracking-[-0.08em]">
              <span>made in</span>
              <span className="text-white [-webkit-text-stroke:3px_#0B0B0F]">J&amp;K.</span>
            </h1>
            <p className="mt-6 max-w-[560px] text-[19px] leading-normal font-semibold">
              CurryAF is a practice platform for JKSSB aspirants, built by people from here. We think the GK section should be the easiest marks on the paper, not the scariest.
            </p>
          </div>
          <Chinu width={150} fill="#D4FF3F" mood="big" className="anim-wiggle" />
        </div>
      </header>

      <div className="overflow-hidden bg-ink py-3 text-lime" aria-hidden="true">
        <Marquee className="font-display text-[22px] font-extrabold" text="BUILT IN J&K ✦ FOR J&K ✦ FACTS CHECKED BY HUMANS ✦ NO BORING PDFs ✦ WORKS ON 2G ✦ CHINU APPROVED ✦" />
      </div>

      <section className="page-wrap flex flex-wrap gap-10 pt-20 pb-[50px]">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-4 text-lg leading-[1.7]">
          <h2 className="font-display text-[clamp(44px,5.5vw,80px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
            the <span className="font-serif font-normal tracking-[-0.01em] italic">why</span>
          </h2>
          <p>Most prep material for JKSSB is a 40-page PDF forwarded on a group chat. It&apos;s slow to read, hard to remember, and nobody checks if it&apos;s right. J&amp;K GK, the part every local aspirant should own, gets the least attention of all.</p>
          <p>So we made the opposite: ten minutes a day, one question at a time, with the why behind every answer, and a league that makes your whole district want to show up.</p>
          <div className="rounded-3xl border-[3px] border-dashed border-ink bg-white px-5 py-[18px] text-base leading-relaxed text-zinc-700">[Founder story: who started CurryAF, which district, and why. A few honest lines in your own words.]</div>
        </div>
        <div className="grid min-w-0 flex-[1_1_420px] grid-cols-2 gap-4">
          {VALUES.map(([title, text, cls]) => (
            <div key={title} className={`flex flex-col gap-2 rounded-[28px] border-[3px] border-ink p-5 shadow-[4px_4px_0_#0B0B0F] ${cls}`}>
              <span className="font-display text-[26px] leading-[1.05] font-extrabold tracking-[-0.03em]">{title}</span>
              <span className="text-sm leading-normal font-semibold">{text}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="page-wrap pt-[30px] pb-20">
        <h2 className="mb-7 font-display text-[clamp(44px,5.5vw,80px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
          how a question <span className="font-serif font-normal tracking-[-0.01em] italic">gets made</span>
        </h2>
        <div className="flex flex-wrap gap-4">
          {STEPS.map(([n, title, text, cls]) => (
            <div key={n} className={`flex min-w-0 flex-[1_1_240px] flex-col gap-2.5 rounded-[28px] border-[3px] border-ink p-[22px] shadow-[4px_4px_0_#0B0B0F] ${cls}`}>
              <span className="outline-num font-display text-7xl leading-[0.8] font-extrabold tracking-[-0.06em]">{n}</span>
              <span className="font-display text-2xl font-extrabold tracking-[-0.03em]">{title}</span>
              <span className="text-[15px] leading-normal font-medium">{text}</span>
            </div>
          ))}
        </div>
        <p className="mt-[18px] text-[15px] font-semibold">Spotted a wrong answer? Use &ldquo;report a mistake&rdquo; below. Fixes go live fast, and you get +25 aura for catching it.</p>
      </section>

      <section id="contact" className="border-t-[3px] border-ink bg-electric text-white">
        <div className="page-wrap flex flex-wrap items-start gap-10 py-20">
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-[18px]">
            <h2 className="flex flex-col">
              <span className="font-serif text-[clamp(40px,4.4vw,66px)] leading-[0.95] font-normal italic">say</span>
              <span className="font-display text-[clamp(90px,11vw,170px)] leading-[0.8] font-extrabold tracking-[-0.07em] text-lime">hi.</span>
            </h2>
            <p className="text-lg leading-normal text-mist">Questions, bugs, a wrong answer, or you run a coaching centre and want to team up. We read everything.</p>
            {CHANNELS.length > 0 && (
              <div className="flex flex-col gap-2.5">
                {CHANNELS.map(([label, value, href]) => {
                  const body = (
                    <>
                      <span className="block text-xs font-extrabold tracking-[0.12em] text-lime">{label}</span>
                      {value}
                    </>
                  );
                  return href ? (
                    <a key={label} href={href} className="rounded-[18px] bg-ink px-[18px] py-3.5 font-bold break-words hover:underline">{body}</a>
                  ) : (
                    <span key={label} className="rounded-[18px] bg-ink px-[18px] py-3.5 font-bold break-words">{body}</span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-[1_1_520px]">
            {sent ? (
              <div className="flex flex-col items-start gap-3 rounded-[32px] border-[3px] border-ink bg-lime p-[34px] text-ink shadow-[7px_7px_0_#0B0B0F]" role="status">
                <span className="anim-pop font-display text-[56px] leading-none font-extrabold tracking-[-0.05em]">sent.</span>
                <p className="text-lg leading-normal font-semibold">We read every message, and we&apos;ll reply to the email or phone number you left.</p>
                <p className="rounded-2xl border-2 border-dashed border-ink bg-white px-4 py-3 text-sm font-bold">Found a wrong answer while practising? The &ldquo;report it&rdquo; link under the question is quickest: it tells us exactly which one, and you get +25 aura if we fix it.</p>
                <button type="button" onClick={() => setSent(false)} className="min-h-12 cursor-pointer rounded-full border-[2.5px] border-ink bg-white px-5 text-[15px] font-extrabold">send another</button>
              </div>
            ) : (
              <form
                onSubmit={(e) => void send(e)}
                className="flex flex-col gap-4 rounded-[32px] border-[3px] border-ink bg-white p-[clamp(20px,3vw,32px)] text-ink shadow-[7px_7px_0_#0B0B0F]"
              >
                <div className="flex flex-wrap gap-3.5">
                  <div className="flex flex-[1_1_200px] flex-col gap-1.5">
                    <label htmlFor="ab-name" className="text-sm font-extrabold">name</label>
                    <input id="ab-name" name="name" type="text" autoComplete="name" required maxLength={80} defaultValue={signedIn?.user.name ?? ""} key={signedIn?.user.id ?? "guest"} className={FIELD} />
                  </div>
                  <div className="flex flex-[1_1_200px] flex-col gap-1.5">
                    <label htmlFor="ab-contact" className="text-sm font-extrabold">email or phone</label>
                    <input id="ab-contact" name="contact" type="text" autoComplete="email" required minLength={5} maxLength={120} defaultValue={signedIn?.user.email ?? signedIn?.user.phone ?? ""} key={signedIn?.user.id ?? "guest"} className={FIELD} />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-extrabold">what&apos;s it about?</span>
                  <div role="group" aria-label="Topic" className="flex flex-wrap gap-2">
                    {TOPICS.map(([id, label]) => (
                      <button key={id} type="button" aria-pressed={topic === id} onClick={() => setTopic(id)} className={`min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-4 text-sm font-extrabold ${topic === id ? "-rotate-2 bg-pink" : "bg-white"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="ab-msg" className="text-sm font-extrabold">{cur[2]}</label>
                  <textarea id="ab-msg" name="message" rows={5} required minLength={10} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={cur[3]} className={`${FIELD} resize-y font-medium`} />
                </div>
                <button type="submit" disabled={sending} className="flex min-h-[58px] cursor-pointer items-center gap-3 self-start rounded-full bg-ink pr-2 pl-6 font-display text-[19px] font-extrabold text-lime shadow-[4px_4px_0_#FF8AD1] disabled:opacity-60">
                  {sending ? "sending…" : "send it"} <ArrowCircle size={42} bg="#D4FF3F" color="#0B0B0F" icon="right" />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <SiteFooter extra={<Link href="/privacy" className="underline">Privacy &amp; Terms</Link>} />
    </div>
  );
}
