"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Gate from "@/components/Gate";
import { AppNav } from "@/components/site";
import { toast } from "@/components/toast";
import { ArrowCircle } from "@/components/ui";
import { DISTRICTS, EXAMS } from "@/data/sample";
import { api, errorText, forgetAll, useApi } from "@/lib/api";
import { authClient, toE164 } from "@/lib/auth-client";
import { setQuery, WithQuery } from "@/lib/query";
import type { Dashboard, SignedInMe, Payment } from "@/lib/types";
import { initialOf, maskPhone, planName, priceText, useMe, usePlan, usePrefs, useProfile, usePublic, type Pref, type Profile } from "@/lib/user";

type Tab = "profile" | "prefs" | "plan" | "account";
type Student = SignedInMe & { profile: NonNullable<SignedInMe["profile"]> };

const TABS: [Tab, string][] = [["profile", "your vibe"], ["prefs", "notifications & feel"], ["plan", "plan & payments"], ["account", "account"]];
const AVATARS: [string, string][] = [["pink", "#FF8AD1"], ["lime", "#D4FF3F"], ["blue", "#2F5BFF"], ["orange", "#FF6A2B"], ["lilac", "#B9A6FF"]];
const GOALS: [string, string, string, string][] = [["chill", "chill", "5 Qs a day", "#B9A6FF"], ["serious", "locked in", "15 Qs a day", "#D4FF3F"], ["unhinged", "unhinged", "30 Qs a day", "#FF6A2B"]];
const PREFS: [Pref, string, string][] = [
  ["drop", "daily drop reminder", "a nudge when the new quiz is live"],
  ["streak", "streak saver", "a heads-up at 9 PM if you haven't practised today"],
  ["league", "league updates", "when your district moves on the leaderboard"],
  ["calm", "calm mode", "less motion on every page"],
  ["lite", "lite mode for 2G", "no animations, so pages stay light"],
  ["sound", "sound effects", "little sounds for right answers and combos"],
];
const BADGE_LOOK = ["-rotate-3 bg-lime", "rotate-2 bg-orange", "bg-pink", "-rotate-2 bg-lilac"];
const PRODUCT_NAME: Record<Payment["product"], string> = { pro_month: "Pro · 1 month", pro_year: "Pro · 1 year", pack: "exam pack" };
const LINK_ERRORS: Record<string, string> = {
  account_already_linked_to_different_user: "That Google account already belongs to another CurryAF account.",
  unable_to_link_account: "Google couldn't be connected. Try again.",
  access_denied: "Google connection was cancelled.",
};

const PANEL = "anim-in flex flex-col rounded-[32px] border-[1.5px] border-zinc-800 bg-[#141419] p-[clamp(20px,3vw,34px)]";
const FIELD = "rounded-2xl border-2 border-zinc-800 bg-ink px-4 py-3.5 text-lg font-bold text-white focus:border-lime focus:shadow-[0_0_0_4px_rgba(212,255,63,0.22)] focus:outline-none disabled:opacity-60";
const GHOST_BTN = "min-h-11 cursor-pointer rounded-full border-[1.5px] border-zinc-600 px-4 text-sm font-extrabold text-white disabled:cursor-default disabled:opacity-60";

/** "2026-12-03" → "3 Dec 2026" */
const dayText = (day: string) => new Date(`${day.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Heading({ plain, accent }: { plain: string; accent?: string }) {
  return (
    <h2 className="font-display text-[40px] font-extrabold tracking-[-0.04em]">
      {plain} {accent && <span className="font-serif font-normal tracking-normal text-lime italic">{accent}</span>}
    </h2>
  );
}

export default function ProfileView() {
  return (
    <Gate fallback={<div className="min-h-screen bg-ink" aria-busy="true" />}>
      {(me) => (
        <WithQuery>
          {(q) => {
            const asked = q.get("tab");
            const start = TABS.find(([id]) => id === asked)?.[0] ?? "profile";
            const linkError = q.get("error");
            const notice = linkError ? (LINK_ERRORS[linkError] ?? "Google couldn't be connected. Try again.") : q.get("linked") === "google" ? "Google connected. You can sign in with it now." : null;
            return <ProfileSettings key={start} start={start} me={me} notice={notice} />;
          }}
        </WithQuery>
      )}
    </Gate>
  );
}

function ProfileSettings({ start, me, notice }: { start: Tab; me: Student; notice: string | null }) {
  const [tab, setTab] = useState<Tab>(start);
  const [profile, setProfile] = useProfile();
  const [prefs, setPrefs] = usePrefs();
  const info = usePublic();
  const { data: d } = useApi<Dashboard>("/api/dashboard");
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const [saving, setSaving] = useState(false);
  const form = { ...profile, ...draft };
  const edit = (change: Partial<Profile>) => setDraft((x) => ({ ...x, ...change }));
  const dirty = Object.entries(draft).some(([k, v]) => profile[k as keyof Profile] !== v);
  const lockedUntil = me.profile.districtLockedUntil;
  const exams = info?.exams.length ? info.exams : [...EXAMS, "Other"];

  // Coming back from Google's link page: say how it went, once, and tidy the address.
  const told = useRef(false);
  useEffect(() => {
    if (!notice || told.current) return;
    told.current = true;
    toast(notice);
    setQuery("error", null);
    setQuery("error_description", null);
    setQuery("linked", null);
  }, [notice]);

  async function saveProfile() {
    const name = form.name.trim();
    const username = form.username.trim().toLowerCase();
    if (!name) return toast("add a name first.");
    if (!/^[a-z0-9._]{3,20}$/.test(username)) return toast("usernames are 3–20 letters, numbers, dots or underscores.");
    setSaving(true);
    try {
      await setProfile({ ...form, name, username });
      setDraft({});
      toast("saved. looking good.");
    } catch {
      // useProfile already said what went wrong.
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-ink text-white">
      <AppNav active="Profile" avatarColor={profile.avatar} />

      <header className="page-wrap flex flex-wrap items-end gap-6 pt-10 pb-[30px]">
        <div aria-hidden="true" className="flex size-[140px] -rotate-6 items-center justify-center rounded-full border-4 border-white font-display text-[64px] font-extrabold text-ink shadow-[6px_6px_0_#D4FF3F]" style={{ background: form.avatar }}>{initialOf(form.name)}</div>
        <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-1.5">
          <h1 className="font-display text-[clamp(64px,8vw,120px)] leading-[0.85] font-extrabold tracking-[-0.07em] break-words">{profile.name.toLowerCase()}.</h1>
          <span className="font-serif text-[30px] text-zinc-300 italic">
            @{profile.username} · {profile.district}
            {d ? ` · aura lvl ${String(d.level.level).padStart(2, "0")} · day ${d.studyDay} of study era` : ""}
          </span>
        </div>
        {d && (
          <ul className="flex flex-wrap gap-2" aria-label="Badges">
            {d.badges.map((b, i) =>
              b.earned ? (
                <li key={b.id} className={`${BADGE_LOOK[i % BADGE_LOOK.length]} rounded-full px-3.5 py-1.5 text-sm font-extrabold text-ink`}>{b.label}</li>
              ) : (
                <li key={b.id} title={b.how} className="rounded-full border-2 border-dashed border-zinc-600 px-3.5 py-1 text-sm font-extrabold text-zinc-400">
                  {b.label} · locked<span className="sr-only">. {b.how}</span>
                </li>
              ),
            )}
          </ul>
        )}
      </header>

      <div className="page-wrap flex flex-wrap items-start gap-7 pt-2.5 pb-20">
        <nav aria-label="Settings sections" className="flex max-w-full flex-[1_1_220px] flex-col gap-1">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => setTab(id)}
              className={`min-h-[50px] cursor-pointer rounded-2xl px-[18px] text-left text-base font-bold ${tab === id ? "bg-lime text-ink" : "text-zinc-300 hover:bg-zinc-900"}`}
            >
              {label}
            </button>
          ))}
        </nav>

        <main className="min-w-0 flex-[999_1_640px]">
          {tab === "profile" && (
            <div className={`${PANEL} gap-[22px]`}>
              <Heading plain="your" accent="vibe" />
              <div className="flex flex-wrap gap-4">
                <div className="flex flex-[1_1_240px] flex-col gap-2">
                  <label htmlFor="pf-name" className="text-sm font-extrabold text-zinc-300">name</label>
                  <input id="pf-name" type="text" value={form.name} maxLength={40} onChange={(e) => edit({ name: e.target.value })} autoComplete="given-name" className={FIELD} />
                </div>
                <div className="flex flex-[1_1_240px] flex-col gap-2">
                  <label htmlFor="pf-user" className="text-sm font-extrabold text-zinc-300">username</label>
                  <input id="pf-user" type="text" value={form.username} maxLength={20} onChange={(e) => edit({ username: e.target.value.replace(/\s/g, "").toLowerCase() })} autoComplete="username" spellCheck={false} className={FIELD} />
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-extrabold text-zinc-300">avatar vibe</span>
                <div role="group" aria-label="Avatar colour" className="flex gap-2.5">
                  {AVATARS.map(([name, c]) => (
                    <button
                      key={name}
                      type="button"
                      aria-label={`${name} avatar`}
                      aria-pressed={form.avatar === c}
                      onClick={() => edit({ avatar: c })}
                      className={`size-11 cursor-pointer rounded-full border-2 ${form.avatar === c ? "border-white shadow-[0_0_0_3px_#141419,0_0_0_5px_#FFFFFF]" : "border-zinc-800"}`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="pf-district" className="text-sm font-extrabold text-zinc-300">
                  district{" "}
                  <span className="text-pink">
                    {lockedUntil ? `· you switched this season. next switch from ${dayText(lockedUntil)}` : "· you can switch once per league season, and your season aura moves with you"}
                  </span>
                </label>
                <select id="pf-district" value={form.district} disabled={!!lockedUntil} onChange={(e) => edit({ district: e.target.value })} className={`${FIELD} max-w-[420px]`}>
                  {DISTRICTS.map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-extrabold text-zinc-300">target exam</span>
                <div className="flex flex-wrap gap-2">
                  {exams.map((e) => (
                    <button key={e} type="button" aria-pressed={form.exam === e} onClick={() => edit({ exam: e })} className={`min-h-11 cursor-pointer rounded-full border-2 px-4 text-sm font-extrabold ${form.exam === e ? "border-pink bg-pink text-ink" : "border-zinc-700 text-white"}`}>
                      {e}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-extrabold text-zinc-300">daily goal</span>
                <div className="grid max-w-[560px] grid-cols-3 gap-2">
                  {GOALS.map(([id, label, sub, c]) => {
                    const on = form.goal === id;
                    return (
                      <button key={id} type="button" aria-pressed={on} onClick={() => edit({ goal: id })} className={`flex cursor-pointer flex-col items-start gap-0.5 rounded-[18px] border-2 px-3.5 py-3 text-left ${on ? "text-ink" : "border-zinc-800 bg-ink text-white"}`} style={on ? { background: c, borderColor: c } : undefined}>
                        <span className="font-display text-lg font-extrabold">{label}</span>
                        <span className="text-xs font-bold">{sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => void saveProfile()} disabled={saving || !dirty} className="min-h-14 cursor-pointer rounded-full bg-lime px-[26px] font-display text-[19px] font-extrabold text-ink shadow-[4px_4px_0_#FF8AD1] disabled:cursor-default disabled:opacity-60">
                  {saving ? "saving…" : "save changes"}
                </button>
                {dirty && <span className="text-sm font-bold text-pink">you have unsaved changes</span>}
              </div>
            </div>
          )}

          {tab === "prefs" && (
            <div className={`${PANEL} gap-2`}>
              <div className="mb-3 flex flex-col gap-1.5">
                <Heading plain="how it" accent="feels" />
                <p className="text-sm text-zinc-400">Reminders and sound effects aren&apos;t switched on yet. Your choices are saved and will apply when they are. Calm and lite mode work now.</p>
              </div>
              {PREFS.map(([id, label, sub]) => {
                const on = prefs[id];
                return (
                  <div key={id} className="flex items-center justify-between gap-4 border-b-[1.5px] border-zinc-800 py-4">
                    <span className="flex flex-col gap-0.5">
                      <span id={`pref-${id}`} className="text-[17px] font-extrabold">{label}</span>
                      <span className="text-sm text-zinc-400">{sub}</span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-labelledby={`pref-${id}`}
                      onClick={() => void setPrefs((p) => ({ ...p, [id]: !p[id] }))}
                      className={`relative h-[34px] w-[60px] shrink-0 cursor-pointer rounded-full border-2 transition-colors ${on ? "border-lime bg-lime" : "border-zinc-700 bg-ink"}`}
                    >
                      <span className={`absolute top-[3px] size-6 rounded-full transition-[left] ${on ? "left-[29px] bg-ink" : "left-[3px] bg-zinc-500"}`} />
                    </button>
                  </div>
                );
              })}
              <div className="flex flex-wrap items-center justify-between gap-3 py-4">
                <span className="flex flex-col gap-0.5">
                  <label htmlFor="pf-time" className="text-[17px] font-extrabold">daily drop reminder time</label>
                  <span className="text-sm text-zinc-400">once a day. no spam.</span>
                </span>
                <select id="pf-time" value={prefs.time} onChange={(e) => void setPrefs((p) => ({ ...p, time: e.target.value }))} className="rounded-[14px] border-2 border-zinc-800 bg-ink px-3.5 py-2.5 text-base font-bold text-white">
                  {["6:00 AM", "7:00 AM", "8:00 AM", "6:00 PM", "9:00 PM"].map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
          )}

          {tab === "plan" && <PlanTab freeMocks={info?.freeLimits.fullMocksPerMonth ?? 1} />}

          {tab === "account" && <AccountTab me={me} />}
        </main>
      </div>
    </div>
  );
}

/* ── Plan & payments ───────────────────────────────────────────────── */

function PlanTab({ freeMocks }: { freeMocks: number }) {
  const [plan] = usePlan();
  const { data, error } = useApi<{ payments: Payment[] }>("/api/me/payments");
  // Several packs, or packs alongside Pro, are listed one by one so each can be extended.
  const packList = plan.packs && (plan.packs.length > 1 || plan.tier === "pro") ? plan.packs : null;
  const extend = plan.tier === "pack" ? `/checkout?plan=pack&exam=${encodeURIComponent(plan.exam ?? "")}` : `/checkout?plan=pro&billing=${plan.billing === "year" ? "year" : "month"}`;
  return (
    <div className="anim-in flex flex-col gap-5">
      <div className={`${PANEL} flex-row flex-wrap items-center justify-between gap-[18px]`}>
        <span className="flex flex-col gap-1">
          <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-400">CURRENT PLAN</span>
          <span className="font-display text-[52px] leading-none font-extrabold tracking-[-0.05em]">{planName(plan)}</span>
          <span className="text-[15px] text-zinc-300">
            {plan.tier === "free"
              ? `${freeMocks} free full ${freeMocks === 1 ? "mock" : "mocks"} a month · daily drop and league always free`
              : `${plan.since ? `since ${dayText(plan.since)} · ` : ""}${plan.until ? `runs until ${dayText(plan.until)}` : ""} · doesn't renew by itself`}
          </span>
        </span>
        {plan.tier === "free" ? (
          <Link href="/pricing" className="flex h-[60px] items-center gap-3 rounded-full bg-lime pr-2 pl-6 font-display text-xl font-extrabold text-ink">
            go Pro <ArrowCircle size={44} />
          </Link>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {plan.tier === "pack" && <Link href="/checkout?plan=pro" className="flex min-h-11 items-center rounded-full bg-lime px-5 text-sm font-extrabold text-ink">switch to Pro</Link>}
            {!packList && <Link href={extend} className="flex min-h-11 items-center rounded-full border-[1.5px] border-zinc-600 px-4 text-sm font-extrabold text-white">add more time</Link>}
          </div>
        )}
        {packList && (
          <ul className="flex w-full flex-col gap-2" aria-label="Your exam packs">
            {packList.map((p) => (
              <li key={p.exam} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[1.5px] border-zinc-700 px-4 py-2.5 text-[15px] text-zinc-300">
                <span><strong className="text-white">{p.exam} pack</strong> · runs until {dayText(p.until)}</span>
                <Link href={`/checkout?plan=pack&exam=${encodeURIComponent(p.exam)}`} className="py-1 text-sm font-extrabold text-white underline underline-offset-[3px]">add more time</Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className={`${PANEL} gap-2.5`}>
        <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-400">PAYMENTS</span>
        {error ? (
          <p className="text-base text-zinc-300">{errorText(error)}</p>
        ) : !data ? (
          <p className="text-base text-zinc-400" aria-busy="true">loading…</p>
        ) : data.payments.length === 0 ? (
          <p className="text-base text-zinc-300">No payments yet. When you buy a plan, it shows up here.</p>
        ) : (
          <ul className="flex flex-col">
            {data.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-zinc-800 py-3 last:border-b-0">
                <span className="flex flex-col">
                  <span className="font-extrabold">{p.product === "pack" ? `${p.exam} pack` : PRODUCT_NAME[p.product]}{p.paidAt ? ` · ${dayText(p.paidAt)}` : ""}</span>
                  <span className="text-sm text-zinc-400">{p.method ? `paid by ${p.method === "netbanking" ? "net banking" : p.method === "upi" ? "UPI" : p.method} · ` : ""}ref {p.id}</span>
                </span>
                <span className="font-display text-lg font-extrabold">{priceText(p.amount)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-zinc-400">
          Plans don&apos;t renew by themselves, so there&apos;s nothing to cancel. Quote the ref if you write to us about a payment. See the <Link href="/refunds" className="underline">refund policy</Link>.
        </p>
      </div>
    </div>
  );
}

/* ── Account: phone, Google, data, sign-out, delete ───────────────── */

function AccountTab({ me }: { me: Student }) {
  const router = useRouter();
  const { mutate } = useMe();
  const phoneOn = me.auth.phoneEnabled;
  const googleOn = me.auth.googleEnabled;
  const current = me.user.phone ?? "";
  // Changing (or adding) the phone number: type it, then the 6-digit code.
  const [phoneStep, setPhoneStep] = useState<"number" | "code" | null>(null);
  const [newPhone, setNewPhone] = useState("");
  const [code, setCode] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [busy, setBusy] = useState<"phone" | "google" | "out" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const digits = newPhone.replace(/\D/g, "").slice(-10);

  async function sendCode() {
    if (!/^[6-9]\d{9}$/.test(digits)) return setPhoneError("enter a 10-digit mobile number.");
    if (digits === current) return setPhoneError("that's already your number.");
    setBusy("phone");
    const { error } = await authClient.phoneNumber.sendOtp({ phoneNumber: toE164(digits) });
    setBusy(null);
    if (error) return setPhoneError(error.status === 429 ? "too many tries. wait a few minutes and go again." : "couldn't send the code. try again.");
    setPhoneError("");
    setCode("");
    setPhoneStep("code");
    if (me.auth.phoneDev) toast("dev mode: the code is printed in the server console.");
  }

  async function verifyCode() {
    if (code.length !== 6) return setPhoneError("type all 6 digits.");
    setBusy("phone");
    const { error } = await authClient.phoneNumber.verify({ phoneNumber: toE164(digits), code, updatePhoneNumber: true });
    if (error) {
      setBusy(null);
      const m = error.message ?? "";
      return setPhoneError(
        /already exists/i.test(m) ? "that number is already on another account."
          : /expired/i.test(m) ? "that code expired. send a new one."
          : /too many/i.test(m) || error.status === 403 ? "too many wrong tries. send a new code."
          : "that code isn't right. check the text and try again.",
      );
    }
    await mutate();
    setBusy(null);
    setPhoneStep(null);
    toast(current ? "number changed." : "number added. you can sign in with it now.");
  }

  async function connectGoogle() {
    setBusy("google");
    const { error } = await authClient.linkSocial({ provider: "google", callbackURL: "/profile?tab=account&linked=google", errorCallbackURL: "/profile?tab=account" });
    if (error) {
      setBusy(null);
      toast(error.message ?? "Google couldn't be connected. Try again.");
    }
  }

  async function disconnectGoogle() {
    setBusy("google");
    try {
      await api("/api/me/google", { method: "DELETE" });
      await mutate();
      toast("Google disconnected. you'll sign in with your phone.");
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  async function signOut() {
    setBusy("out");
    await authClient.signOut().catch(() => undefined);
    await forgetAll();
    router.replace("/");
  }

  async function deleteAccount() {
    setBusy("delete");
    try {
      await api("/api/me", { method: "DELETE" });
      await forgetAll();
      toast("your account and everything in it is deleted.");
      router.replace("/");
    } catch (e) {
      setBusy(null);
      toast(errorText(e));
    }
  }

  return (
    <div className="anim-in flex flex-col gap-5">
      <div className={`${PANEL} gap-1`}>
        <div className="mb-2.5"><Heading plain="account" /></div>
        <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-zinc-800 py-3.5">
          <span className="flex flex-col">
            <span className="font-extrabold">phone</span>
            <span className="text-sm text-zinc-400">{phoneOn ? maskPhone(current) : `${current ? `${maskPhone(current)} · ` : ""}phone sign-in isn't switched on yet`}</span>
          </span>
          {phoneOn && !phoneStep && (
            <button type="button" onClick={() => { setPhoneStep("number"); setNewPhone(""); setCode(""); setPhoneError(""); }} className={GHOST_BTN}>
              {current ? "change" : "add"}
            </button>
          )}
        </div>
        {phoneStep && (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (busy) return;
              void (phoneStep === "number" ? sendCode() : verifyCode());
            }}
            className="anim-in flex flex-col gap-3 border-b-[1.5px] border-zinc-800 py-4"
          >
            {phoneStep === "number" ? (
              <label className="flex flex-col gap-2 text-sm font-extrabold text-zinc-300">
                {current ? "new phone number" : "your phone number"}
                <input type="tel" inputMode="numeric" autoComplete="tel-national" autoFocus value={newPhone} onChange={(e) => { setNewPhone(e.target.value); setPhoneError(""); }} placeholder="98765 43210" aria-invalid={!!phoneError} className={`${FIELD} max-w-[320px]`} />
              </label>
            ) : (
              <label className="flex flex-col gap-2 text-sm font-extrabold text-zinc-300">
                6-digit code sent to +91 {digits}
                <input type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "")); setPhoneError(""); }} aria-invalid={!!phoneError} className={`${FIELD} max-w-[200px] tracking-[0.3em]`} />
              </label>
            )}
            {phoneError && <span role="alert" className="text-sm font-bold text-pink">{phoneError}</span>}
            <div className="flex flex-wrap gap-2.5">
              <button type="submit" disabled={busy === "phone"} className="min-h-11 cursor-pointer rounded-full bg-lime px-5 text-sm font-extrabold text-ink disabled:opacity-60">
                {busy === "phone" ? "one sec…" : phoneStep === "number" ? "send the code" : "verify"}
              </button>
              {phoneStep === "code" && <button type="button" disabled={busy === "phone"} onClick={() => { setPhoneStep("number"); setPhoneError(""); }} className={GHOST_BTN}>different number</button>}
              <button type="button" onClick={() => setPhoneStep(null)} className={GHOST_BTN}>cancel</button>
            </div>
          </form>
        )}
        <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-zinc-800 py-3.5">
          <span className="flex flex-col">
            <span className="font-extrabold">Google</span>
            <span className="text-sm text-zinc-400">
              {me.user.google ? `connected${me.user.email ? ` · ${me.user.email}` : ""}` : googleOn ? "not connected · you sign in with your phone" : "Google sign-in isn't switched on yet"}
            </span>
          </span>
          {me.user.google ? (
            <button type="button" disabled={busy === "google"} onClick={() => void disconnectGoogle()} className={GHOST_BTN}>disconnect</button>
          ) : googleOn ? (
            <button type="button" disabled={busy === "google"} onClick={() => void connectGoogle()} className={GHOST_BTN}>connect</button>
          ) : null}
        </div>
        <div className="flex items-center justify-between gap-3 py-3.5">
          <span className="flex flex-col">
            <span className="font-extrabold">download my data</span>
            <span className="text-sm text-zinc-400">everything we store about you, in one file</span>
          </span>
          <a href="/api/me/export" download className={`${GHOST_BTN} flex items-center`}>download</a>
        </div>
        <button type="button" disabled={busy === "out"} onClick={() => void signOut()} className="mt-3 flex min-h-[52px] cursor-pointer items-center self-start rounded-full bg-white px-6 font-display text-[17px] font-extrabold text-ink disabled:opacity-60">
          {busy === "out" ? "logging out…" : "log out"}
        </button>
      </div>
      <div className="flex flex-col gap-3 rounded-[32px] border-2 border-red-400 p-[clamp(20px,3vw,34px)]">
        <span className="text-xs font-extrabold tracking-[0.14em] text-red-400">DANGER ZONE</span>
        <p className="text-base text-zinc-300">
          Deleting your account removes your aura, streaks, stats, saved questions and league history. It can&apos;t be undone. Payment records are kept without your name, because tax law asks for them.
        </p>
        {confirmDelete ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-extrabold">sure? this is permanent.</span>
            <button type="button" autoFocus onClick={() => setConfirmDelete(false)} className={GHOST_BTN}>keep my account</button>
            <button type="button" disabled={busy === "delete"} onClick={() => void deleteAccount()} className="min-h-12 cursor-pointer rounded-full bg-red-400 px-5 text-[15px] font-extrabold text-ink disabled:opacity-60">
              {busy === "delete" ? "deleting…" : "yes, delete forever"}
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-12 cursor-pointer self-start rounded-full border-2 border-red-400 px-5 text-[15px] font-extrabold text-red-400">delete my account</button>
        )}
      </div>
    </div>
  );
}
