"use client";

import Link from "next/link";
import { useState } from "react";
import { ACCENTS } from "@/design/accents";
import { AccentBadge } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Sheet, toast } from "@/design/overlay";
import { Button, Field, Tag } from "@/design/ui";
import { KineticText } from "@/design/kinetic";
import { levelOf } from "@/content/curriculum";
import { errorText } from "@/lib/api";
import { signOut, useLearner, useSaveLearner } from "@/lib/session";
import { Avatar } from "../app/AppShell";
import { GOALS, LEVELS } from "../onboarding/Onboarding";
import { StreakFlame } from "../progress/widgets";

const LINKS: { href: string; label: string; detail: string; icon: IconName }[] = [
  { href: "/words", label: "Saved words", detail: "Your phrasebook", icon: "bookmark" },
  { href: "/achievements", label: "Achievements", detail: "Badges and progress", icon: "star" },
  { href: "/leaderboard", label: "League", detail: "This week's table", icon: "trophy" },
  { href: "/notifications", label: "Notifications", detail: "Reminders and news", icon: "bell" },
  { href: "/settings", label: "Settings", detail: "Goal, reminders, privacy, account", icon: "settings" },
  { href: "/subscription", label: "Subscription", detail: "Your plan and payments", icon: "crown" },
  { href: "/faq", label: "Help", detail: "Questions and contact", icon: "info" },
];

export const AVATAR_COLOURS = ["#7C5CFF", "#DA3224", "#2D4EF5", "#E0A300", "#1E8466", "#FF6A1A"] as const;

function EditProfile({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, learner } = useLearner();
  const save = useSaveLearner();
  const [name, setName] = useState(user.name);
  const [handle, setHandle] = useState(learner.handle);
  const [avatar, setAvatar] = useState(learner.avatar);
  const [err, setErr] = useState<{ name?: string; handle?: string }>({});
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open={open} onClose={onClose} title="Edit profile" description="This is how you appear in leagues.">
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const h = handle.trim().toLowerCase();
          const next: typeof err = {};
          if (!name.trim()) next.name = "Add a name, even a nickname.";
          if (!/^[a-z0-9._]{3,20}$/.test(h)) next.handle = "Use 3–20 letters, numbers, dots or underscores.";
          setErr(next);
          if (next.name || next.handle) return;
          setBusy(true);
          try {
            await save({ name: name.trim(), handle: h, avatar });
            toast("Profile saved", { icon: "check", tone: "good" });
            onClose();
          } catch (e) {
            const m = errorText(e);
            if (/username/i.test(m)) setErr({ handle: m });
            else toast(m);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field
          label="Name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setErr((x) => ({ ...x, name: undefined }));
          }}
          error={err.name}
          maxLength={40}
          autoComplete="nickname"
        />
        <Field
          label="Username"
          value={handle}
          onChange={(e) => {
            setHandle(e.target.value);
            setErr((x) => ({ ...x, handle: undefined }));
          }}
          error={err.handle}
          hint="Letters, numbers, dots and underscores."
          maxLength={20}
          autoCapitalize="none"
          spellCheck={false}
        />
        <fieldset>
          <legend className="mb-2 text-[15px] font-semibold">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {AVATAR_COLOURS.map((c) => (
              <label key={c} className="relative cursor-pointer">
                <input type="radio" name="avatar" value={c} checked={avatar === c} onChange={() => setAvatar(c)} className="peer sr-only" />
                <span className="block size-11 rounded-full ring-offset-2 ring-offset-white peer-checked:ring-2 peer-checked:ring-night peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-aura" style={{ background: c }} />
                <span className="sr-only">{c}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-2 flex gap-2">
          <Button variant="soft" block onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" block disabled={busy}>
            {busy ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

const joined = (iso: string) => {
  const d = new Date(iso);
  return Date.now() - d.getTime() < 86_400_000 ? "Joined today" : `Learning since ${d.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`;
};

export function Me() {
  const { user, learner, glance, isPlus } = useLearner();
  const [edit, setEdit] = useState(false);
  const goal = GOALS.find((g) => g.id === learner.goal);
  const level = LEVELS.find((l) => l.id === learner.level);
  const lv = levelOf(glance.level.aura);
  const name = user.name || `@${learner.handle}`;

  return (
    <div className="shell-wide pt-6 sm:pt-10">
      <section className="relative overflow-hidden rounded-[36px] bg-night p-6 text-white sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 size-72 rounded-full bg-aura/40 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className="self-start rounded-full ring-4 ring-white/15">
            <Avatar size={104} />
          </span>
          <div className="min-w-0 flex-1">
            <KineticText key={name} as="h1" trigger="mount" text={name} className="display text-[clamp(40px,5vw,64px)] leading-none break-words" />
            <p className="mt-2 text-white/70">
              @{learner.handle} · {joined(learner.joined)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {isPlus ? (
                <Tag tone="white" icon="crown">
                  Plus
                </Tag>
              ) : (
                <Tag tone="night" className="ring-1 ring-white/25">
                  Free plan
                </Tag>
              )}
              <Tag tone="aura" icon="aura">
                Level {lv.level}: {glance.level.aura.toLocaleString("en-GB")} Aura
              </Tag>
            </div>
          </div>
          <Button variant="light" icon="pen" onClick={() => setEdit(true)} className="self-start sm:self-center">
            Edit profile
          </Button>
        </div>
      </section>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col gap-5">
          <section aria-labelledby="stats-h" className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06]">
            <h2 id="stats-h" className="text-lg font-semibold">
              At a glance
            </h2>
            <div className="mt-4 flex items-center gap-5">
              <StreakFlame n={glance.streak} size={70} />
              <dl className="grid flex-1 grid-cols-3 gap-3">
                {(
                  [
                    ["Day streak", glance.streak],
                    ["Words", glance.words],
                    ["Badges", glance.badges],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[13px] font-semibold text-mute">{k}</dt>
                    <dd className="display-tight text-[28px] tabular">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <Link href="/progress" className="mt-4 inline-flex min-h-10 items-center gap-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">
              Full progress
            </Link>
          </section>

          <section aria-labelledby="learn-h" className="rounded-[32px] bg-white p-6 ring-1 ring-night/[0.06]">
            <div className="flex items-center justify-between gap-3">
              <h2 id="learn-h" className="text-lg font-semibold">
                Your learning
              </h2>
              <Link href="/settings#learning" className="inline-flex min-h-10 items-center text-[15px] font-semibold underline decoration-2 underline-offset-4">
                Change
              </Link>
            </div>
            <dl className="mt-3 flex flex-col divide-y divide-night/[0.06]">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-mute">Main accent</dt>
                <dd className="flex items-center gap-2 text-right font-semibold">
                  <AccentBadge id={learner.accent} size={26} /> {ACCENTS[learner.accent].long}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-mute">Goal</dt>
                <dd className="text-right font-semibold">{goal?.label}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-mute">Level</dt>
                <dd className="font-semibold">{level?.label}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-mute">Daily goal</dt>
                <dd className="font-semibold">{learner.dailyMinutes} minutes</dd>
              </div>
            </dl>
          </section>
        </div>

        <nav aria-label="Account" className="rounded-[32px] bg-white p-3 ring-1 ring-night/[0.06]">
          <ul className="flex flex-col">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="group flex min-h-16 items-center gap-4 rounded-[22px] px-3 py-2 hover:bg-night/[0.03]">
                  <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-mist">
                    <Icon name={l.icon} size={21} />
                  </span>
                  <span className="flex-1">
                    <span className="block font-semibold">{l.label}</span>
                    <span className="block text-[14px] text-mute">{l.detail}</span>
                  </span>
                  <Icon name="chevronRight" size={20} className="text-mute transition group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
            <li className="mt-1 border-t border-night/[0.06] pt-1">
              <button type="button" onClick={() => signOut()} className="flex min-h-16 w-full items-center gap-4 rounded-[22px] px-3 py-2 text-left text-bad hover:bg-bad-tint">
                <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-bad-tint">
                  <Icon name="logout" size={21} />
                </span>
                <span className="font-semibold">Log out</span>
              </button>
            </li>
          </ul>
        </nav>
      </div>

      <EditProfile key={String(edit)} open={edit} onClose={() => setEdit(false)} />
    </div>
  );
}

