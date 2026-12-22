"use client";

import { useState, type ReactNode } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge } from "@/design/brand";
import { Icon, type IconName } from "@/design/icons";
import { Sheet, toast } from "@/design/overlay";
import { Button, Field, Segmented, Switch } from "@/design/ui";
import { KineticText } from "@/design/kinetic";
import { api, errorText, forgetAll, refresh } from "@/lib/api";
import { hardGo } from "@/lib/nav";
import { authClient } from "@/lib/auth-client";
import { useLearner, useSaveLearner } from "@/lib/session";
import type { LearnerInfo } from "@/lib/types";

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
  const [busy, setBusy] = useState(false);
  const ok = text.trim().toLowerCase() === "delete";
  return (
    <Sheet open={open} onClose={onClose} title="Delete your account?" description="This removes your progress, streak, saved words and badges for good. It can't be undone.">
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ok || busy) return;
          setBusy(true);
          try {
            await api("/api/me", { method: "DELETE" });
            await forgetAll();
            hardGo("/");
          } catch (err) {
            toast(errorText(err));
            setBusy(false);
          }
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
          <Button type="submit" variant="danger" block disabled={!ok || busy}>
            {busy ? "Deleting…" : "Delete account"}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

function ChangePassword({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [err, setErr] = useState<{ current?: string; next?: string }>({});
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open={open} onClose={onClose} title="Change password" description="You'll stay signed in here. Other devices are signed out.">
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const v: typeof err = {};
          if (!current) v.current = "Enter your current password.";
          if (next.length < 8) v.next = "Use at least 8 characters.";
          setErr(v);
          if (v.current || v.next) return;
          setBusy(true);
          const { error } = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
          setBusy(false);
          if (error) {
            if (/password/i.test(error.message ?? "") && error.status === 400) setErr({ current: "That isn't your current password." });
            else toast(error.message || "Couldn't change your password. Try again.");
            return;
          }
          toast("Password changed", { icon: "check", tone: "good" });
          onClose();
        }}
      >
        <Field label="Current password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} error={err.current} />
        <Field label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} error={err.next} hint="At least 8 characters." />
        <div className="mt-2 flex gap-2">
          <Button variant="soft" block onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" block disabled={busy}>
            {busy ? "Saving…" : "Change password"}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

function AccountRows({ onDelete }: { onDelete: () => void }) {
  const { me, user } = useLearner();
  const [pw, setPw] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(null);
    }
  };
  return (
    <>
      <Row label="Email" description={user.email ? `${user.email}${user.emailVerified ? "" : " (not verified yet)"}` : "No email on this account. You sign in with your phone."}>
        {user.email && !user.emailVerified && me.auth.email ? (
          <Button
            variant="soft"
            size="sm"
            disabled={busy === "verify"}
            onClick={() =>
              run("verify", async () => {
                const { error } = await authClient.sendVerificationEmail({ email: user.email!, callbackURL: "/settings#account" });
                if (error) throw new Error(error.message);
                toast("Check your inbox for a link", { icon: "mail" });
              })
            }
          >
            Send link
          </Button>
        ) : null}
      </Row>
      {user.phone && <Row label="Phone" description={`+91 ${user.phone}`}>{null}</Row>}
      <Row
        label="Password"
        description={user.password ? "Use it with your email to sign in." : user.email ? "No password yet. Set one to sign in with your email." : "Add an email to use a password."}
      >
        {user.password ? (
          <Button variant="soft" size="sm" onClick={() => setPw(true)}>
            Change
          </Button>
        ) : user.email && me.auth.email ? (
          <Button
            variant="soft"
            size="sm"
            disabled={busy === "set"}
            onClick={() =>
              run("set", async () => {
                const { error } = await authClient.requestPasswordReset({ email: user.email!, redirectTo: "/reset-password" });
                if (error) throw new Error(error.message);
                toast("We've emailed you a link to set a password", { icon: "mail" });
              })
            }
          >
            Set a password
          </Button>
        ) : null}
      </Row>
      {(me.auth.google || user.google) && (
        <Row label="Google" description={user.google ? "Connected. You can sign in with Google." : "Sign in with your Google account too."}>
          {user.google ? (
            <Button
              variant="soft"
              size="sm"
              disabled={busy === "google"}
              onClick={() =>
                run("google", async () => {
                  await api("/api/me/google", { method: "DELETE" });
                  refresh("/api/me");
                  toast("Google disconnected", { icon: "check" });
                })
              }
            >
              Disconnect
            </Button>
          ) : (
            <Button
              variant="soft"
              size="sm"
              icon="google"
              disabled={busy === "google"}
              onClick={() =>
                run("google", async () => {
                  const { error } = await authClient.linkSocial({ provider: "google", callbackURL: "/settings#account" });
                  if (error) throw new Error(error.message);
                })
              }
            >
              Connect
            </Button>
          )}
        </Row>
      )}
      <Row label="Download your data" description="Your profile, progress, saved words and payments, as a JSON file.">
        <a href="/api/me/export" download="curryaf-data.json" className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-night/[0.06] px-4 text-[13px] font-semibold hover:bg-night/[0.1]">
          <Icon name="arrowUpRight" size={16} /> Download
        </a>
      </Row>
      <Row label="Delete account" description="Removes your account, progress and recordings for good. Payment records are kept as the law requires.">
        <Button variant="danger" size="sm" icon="trash" onClick={onDelete}>
          Delete account
        </Button>
      </Row>
      <ChangePassword key={String(pw)} open={pw} onClose={() => setPw(false)} />
    </>
  );
}

export function Settings() {
  const { learner } = useLearner();
  const save = useSaveLearner();
  const p = learner.prefs;
  const [del, setDel] = useState(false);
  const saved = (what: string) => toast(`${what} saved`, { icon: "check", tone: "good" });
  const change = (patch: Parameters<typeof save>[0], what?: string) =>
    save(patch)
      .then(() => what && saved(what))
      .catch((e) => toast(errorText(e)));
  const setPrefs = (prefs: Partial<LearnerInfo["prefs"]>) => change({ prefs });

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
                value={learner.accent}
                onChange={(a: AccentId) => change({ accent: a }, "Accent")}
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
                value={String(learner.dailyMinutes)}
                onChange={(m) => change({ dailyMinutes: Number(m) as 5 | 10 | 15 | 30 }, "Daily goal")}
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
            <Switch
              checked={learner.exploreAll}
              onChange={(v) => change({ exploreAll: v })}
              label="Explore all three accents"
              description="Show every accent's path at the same level, not just your main one."
            />
          </Section>

          <Section id="reminders" title="Reminders" sub="Reminders arrive in your notifications, and by email when you've added one.">
            <Switch checked={p.reminders} onChange={(v) => setPrefs({ reminders: v })} label="Daily reminder" description="One nudge if you haven't practised yet that day." />
            {p.reminders && (
              <Row label="Remind me at">
                <input
                  type="time"
                  value={p.reminderTime}
                  onChange={(e) => e.target.value && setPrefs({ reminderTime: e.target.value })}
                  className="min-h-12 rounded-full bg-paper px-4 text-base font-semibold ring-2 ring-night/10 outline-none ring-inset focus:ring-night"
                  aria-label="Reminder time"
                />
              </Row>
            )}
            <Switch checked={p.weeklyEmail} onChange={(v) => setPrefs({ weeklyEmail: v })} label="Weekly progress email" description="A short Sunday summary: minutes, lessons and your streak." />
          </Section>

          <Section id="privacy" title="Privacy">
            <Switch checked={p.leaderboard} onChange={(v) => setPrefs({ leaderboard: v })} label="Show me in leagues" description="Other learners see your first name and weekly Aura. Turn off to practise privately." />
            <Row label="Your voice" description="Your browser turns what you say into text so we can score it (some browsers use their maker's servers for this). We keep the text and the score, never the audio.">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1.5 text-[13px] font-semibold text-mute">
                <Icon name="mic" size={14} /> No audio stored
              </span>
            </Row>
          </Section>

          <Section id="accessibility" title="Accessibility">
            <Switch checked={p.reduceMotion} onChange={(v) => setPrefs({ reduceMotion: v })} label="Reduce motion" description="Turns off confetti, bouncing and page animations. Your device setting is respected either way." />
            <Switch checked={p.sounds} onChange={(v) => setPrefs({ sounds: v })} label="Sound effects" description="Little chimes for right answers and finished lessons." />
          </Section>

          <Section id="account" title="Account">
            <AccountRows onDelete={() => setDel(true)} />
          </Section>
        </div>
      </div>
      <DeleteAccount key={String(del)} open={del} onClose={() => setDel(false)} />
    </div>
  );
}
