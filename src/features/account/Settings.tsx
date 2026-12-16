"use client";

import { useState, type ReactNode } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Sheet, toast } from "@/design/overlay";
import { Button, Segmented, Switch } from "@/design/ui";
import { setPrefs, setProto, useProto } from "@/prototype/store";
import { KineticText } from "@/design/kinetic";

const SECTIONS: { id: string; label: string; icon: IconName }[] = [
  { id: "learning", label: "Learning", icon: "book" },
  { id: "reminders", label: "Reminders", icon: "bell" },
  { id: "privacy", label: "Privacy", icon: "eye" },
  { id: "accessibility", label: "Accessibility", icon: "sparkle" },
  { id: "account", label: "Account", icon: "user" },
];

function Section({ id, title, sub, children }: { id: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06] sm:p-7">
      <h2 id={`${id}-h`} className="text-xl font-semibold">
        {title}
      </h2>
      {sub && <p className="mt-1 text-mute">{sub}</p>}
      <div className="mt-3 divide-y divide-night/[0.06]">{children}</div>
    </section>
  );
}

function Row({ label, description, children }: { label: string; description?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold">{label}</p>
        {description && <p className="mt-0.5 text-sm text-mute">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function DeleteAccount({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState("");
  const ok = text.trim().toLowerCase() === "delete";
  return (
    <Sheet open={open} onClose={onClose} title="Delete your account?" description="This removes your progress, streak, saved words and badges for good. It can't be undone.">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          toast("Prototype only: nothing was deleted", { icon: "info" });
          onClose();
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Type DELETE to confirm</span>
          <input value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" className="min-h-13 rounded-control bg-white px-4 ring-2 ring-night/12 outline-none ring-inset focus:ring-night" />
        </label>
        <div className="flex gap-2">
          <Button variant="soft" block onClick={onClose}>
            Keep my account
          </Button>
          <Button type="submit" variant="danger" block disabled={!ok}>
            Delete account
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export function Settings() {
  const s = useProto();
  const p = s.prefs;
  const [del, setDel] = useState(false);
  const saved = (what: string) => toast(`${what} saved`, { icon: "check", tone: "good" });

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <KineticText as="h1" trigger="mount" pace="title" text="Settings" className="display text-[clamp(36px,8.5vw,80px)]" />
      <p className="mt-2 text-[17px] text-night/75">Changes save as you go.</p>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="lg:sticky lg:top-28 lg:self-start">
          <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:flex-col">
            {SECTIONS.map((x) => (
              <li key={x.id}>
                <a href={`#${x.id}`} className="inline-flex min-h-11 items-center gap-2.5 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap text-night/70 hover:bg-night/[0.05] hover:text-night lg:w-full">
                  <Icon name={x.icon} size={18} /> {x.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex max-w-[760px] flex-col gap-5">
          <Section id="learning" title="Learning">
            <Row label="Main accent" description="What home and practice open with. You can switch any time.">
              <Segmented
                label="Main accent"
                value={s.accent}
                onChange={(a: AccentId) => {
                  setProto({ accent: a });
                  saved("Accent");
                }}
                indicatorClass="bg-accent"
                activeText="text-on-accent"
                options={ACCENT_ORDER.map((id) => ({ value: id, label: ACCENTS[id].name }))}
                render={(o, on) => (
                  <>
                    <span className={on ? "" : "grayscale-[0.4]"}>
                      <AccentBadge id={o.value as AccentId} size={22} />
                    </span>
                    <span className="hidden sm:inline">{o.label}</span>
                  </>
                )}
              />
            </Row>
            <Row label="Daily goal" description="Minutes a day. Your streak counts any day you hit it.">
              <Segmented
                label="Daily goal"
                value={String(s.minutes)}
                onChange={(m) => {
                  setProto({ minutes: Number(m) as 5 | 10 | 15 | 30 });
                  saved("Daily goal");
                }}
                options={["5", "10", "15", "30"].map((m) => ({ value: m, label: `${m} min` }))}
              />
            </Row>
            <Row label="Playback speed" description="Default speed for clips and model answers.">
              <Segmented
                label="Playback speed"
                value={String(p.speed)}
                onChange={(v) => setPrefs({ speed: Number(v) })}
                options={["0.75", "1", "1.25"].map((v) => ({ value: v, label: `${v}×` }))}
              />
            </Row>
            <Switch checked={p.transcripts} onChange={(v) => setPrefs({ transcripts: v })} label="Show transcripts" description="Text appears under listening clips. Turn off for a harder workout." />
          </Section>

          <Section id="reminders" title="Reminders" sub="Notifications are simulated in the prototype; nothing is sent.">
            <Switch checked={p.reminders} onChange={(v) => setPrefs({ reminders: v })} label="Daily reminder" description="One nudge if you haven't practised yet." />
            {p.reminders && (
              <Row label="Remind me at">
                <input
                  type="time"
                  value={p.reminderTime}
                  onChange={(e) => setPrefs({ reminderTime: e.target.value })}
                  className="min-h-12 rounded-full bg-paper px-4 text-base font-semibold ring-2 ring-night/10 outline-none ring-inset focus:ring-night"
                  aria-label="Reminder time"
                />
              </Row>
            )}
            <Switch checked={p.weeklyEmail} onChange={(v) => setPrefs({ weeklyEmail: v })} label="Weekly progress email" description="A short Sunday summary: minutes, words, streak." />
          </Section>

          <Section id="privacy" title="Privacy">
            <Switch checked={p.leaderboard} onChange={(v) => setPrefs({ leaderboard: v })} label="Show me in leagues" description="Other learners see your first name and weekly aura. Turn off to practise privately." />
            <Row label="Your recordings" description="In the full product, recordings are used only to score you and are deleted after 30 days.">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1.5 text-[13px] font-semibold text-mute">
                <Icon name="mic" size={14} /> Not recorded in prototype
              </span>
            </Row>
          </Section>

          <Section id="accessibility" title="Accessibility">
            <Switch checked={p.reduceMotion} onChange={(v) => setPrefs({ reduceMotion: v })} label="Reduce motion" description="Turns off confetti, bouncing and page animations. Your device setting is respected either way." />
            <Switch checked={p.sounds} onChange={(v) => setPrefs({ sounds: v })} label="Sound effects" description="Little chimes for right answers and finished lessons." />
          </Section>

          <Section id="account" title="Account" sub="Example details for the prototype.">
            <Row label="Email" description="maya@example.com">
              <Button variant="soft" size="sm" onClick={() => toast("Prototype: email change not available", { icon: "info" })}>
                Change
              </Button>
            </Row>
            <Row label="Password" description="Last changed 3 months ago">
              <Button variant="soft" size="sm" onClick={() => toast("Prototype: password change not available", { icon: "info" })}>
                Change
              </Button>
            </Row>
            <Row label="Download your data" description="A copy of your progress and saved words.">
              <Button variant="soft" size="sm" icon="arrowUpRight" onClick={() => toast("Prototype: no file is created", { icon: "info" })}>
                Request copy
              </Button>
            </Row>
            <Row label="Delete account" description="Removes everything for good.">
              <Button variant="danger" size="sm" icon="trash" onClick={() => setDel(true)}>
                Delete account
              </Button>
            </Row>
          </Section>
        </div>
      </div>
      <DeleteAccount key={String(del)} open={del} onClose={() => setDel(false)} />
    </div>
  );
}
