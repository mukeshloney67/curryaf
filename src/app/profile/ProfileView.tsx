"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppNav } from "@/components/site";
import { toast } from "@/components/toast";
import { ArrowCircle } from "@/components/ui";
import { DISTRICTS } from "@/data/sample";
import { downloadBlob } from "@/lib/download";
import { WithQuery } from "@/lib/query";
import { clearStored, exportStored } from "@/lib/store";
import { FREE_PLAN, initialOf, maskPhone, planName, usePlan, usePrefs, useProfile, type Pref, type Profile } from "@/lib/user";

type Tab = "profile" | "prefs" | "plan" | "account";

const TABS: [Tab, string][] = [["profile", "your vibe"], ["prefs", "notifications & feel"], ["plan", "plan & payments"], ["account", "account"]];
const AVATARS: [string, string][] = [["pink", "#FF8AD1"], ["lime", "#D4FF3F"], ["blue", "#2F5BFF"], ["orange", "#FF6A2B"], ["lilac", "#B9A6FF"]];
const EXAM_CHOICES = ["Patwari", "Naib Tehsildar", "Junior Assistant", "Supervisor", "Constable", "Other"];
const GOALS: [string, string, string, string][] = [["chill", "chill", "5 Qs a day", "#B9A6FF"], ["serious", "locked in", "15 Qs a day", "#D4FF3F"], ["unhinged", "unhinged", "30 Qs a day", "#FF6A2B"]];
const PREFS: [Pref, string, string][] = [
  ["drop", "daily drop reminder", "a nudge when the new quiz is live"],
  ["streak", "streak saver", "a heads-up at 9 PM if you haven't practised today"],
  ["league", "league updates", "when your district moves on the leaderboard"],
  ["calm", "calm mode", "plain words instead of slang, and less motion"],
  ["lite", "lite mode for 2G", "smaller pages, no animations, fewer images"],
  ["sound", "sound effects", "little sounds for right answers and combos"],
];

const PANEL = "anim-in flex flex-col rounded-[32px] border-[1.5px] border-zinc-800 bg-[#141419] p-[clamp(20px,3vw,34px)]";
const FIELD = "rounded-2xl border-2 border-zinc-800 bg-ink px-4 py-3.5 text-lg font-bold text-white focus:border-lime focus:shadow-[0_0_0_4px_rgba(212,255,63,0.22)] focus:outline-none";
const GHOST_BTN = "min-h-11 cursor-pointer rounded-full border-[1.5px] border-zinc-600 px-4 text-sm font-extrabold text-white";

function Heading({ plain, accent }: { plain: string; accent?: string }) {
  return (
    <h2 className="font-display text-[40px] font-extrabold tracking-[-0.04em]">
      {plain} {accent && <span className="font-serif font-normal tracking-normal text-lime italic">{accent}</span>}
    </h2>
  );
}

export default function ProfileView() {
  return (
    <WithQuery>
      {(q) => {
        const asked = q.get("tab");
        const start = TABS.find(([id]) => id === asked)?.[0] ?? "profile";
        return <ProfileSettings key={start} start={start} />;
      }}
    </WithQuery>
  );
}

function ProfileSettings({ start }: { start: Tab }) {
  const [tab, setTab] = useState<Tab>(start);
  const [plan, setPlan] = usePlan();
  const [confirmCancel, setConfirmCancel] = useState(false);
  // Changing the phone number: type it, then the 6-digit code.
  const [phoneStep, setPhoneStep] = useState<"number" | "code" | null>(null);
  const [newPhone, setNewPhone] = useState("");
  const [code, setCode] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const router = useRouter();
  const [profile, setProfile] = useProfile();
  const [prefs, setPrefs] = usePrefs();
  // Edits not saved yet. The page shows saved values with these on top.
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const form = { ...profile, ...draft };
  const edit = (change: Partial<Profile>) => setDraft((d) => ({ ...d, ...change }));
  const dirty = Object.entries(draft).some(([k, v]) => profile[k as keyof Profile] !== v);

  function saveProfile() {
    if (!form.name.trim()) {
      toast("add a name first.");
      return;
    }
    setProfile(form);
    setDraft({});
    toast("saved. looking good.");
  }

  function togglePref(id: Pref) {
    const on = !prefs[id];
    setPrefs((p) => ({ ...p, [id]: on }));
    if (id === "calm" && on) toast("motion is off. the plain-words version of the copy is still being written.");
  }

  function downloadData() {
    const data = { profile, preferences: prefs, ...exportStored() };
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), "curryaf-my-data.json");
    toast("downloaded what's stored in this browser.");
  }

  function deleteEverything() {
    clearStored();
    toast("deleted everything saved in this browser.");
    router.push("/");
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-ink text-white">
      <AppNav active="Profile" avatarColor={form.avatar} />

      <header className="page-wrap flex flex-wrap items-end gap-6 pt-10 pb-[30px]">
        <div aria-hidden="true" className="flex size-[140px] -rotate-6 items-center justify-center rounded-full border-4 border-white font-display text-[64px] font-extrabold text-ink shadow-[6px_6px_0_#D4FF3F]" style={{ background: form.avatar }}>{initialOf(form.name)}</div>
        <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-1.5">
          <h1 className="font-display text-[clamp(64px,8vw,120px)] leading-[0.85] font-extrabold tracking-[-0.07em] break-words">{profile.name.toLowerCase()}.</h1>
          <span className="font-serif text-[30px] text-zinc-300 italic">@{profile.username} · {profile.district} · aura lvl 07 · day 8 of study era</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="-rotate-3 rounded-full bg-lime px-3.5 py-1.5 text-sm font-extrabold text-ink">early bird</span>
          <span className="rotate-2 rounded-full bg-orange px-3.5 py-1.5 text-sm font-extrabold text-ink">7-day streak</span>
          <span className="rounded-full bg-pink px-3.5 py-1.5 text-sm font-extrabold text-ink">J&amp;K nerd</span>
          <span className="rounded-full border-2 border-dashed border-zinc-600 px-3.5 py-1 text-sm font-extrabold text-zinc-400">speedrunner · locked</span>
        </div>
      </header>

      <div className="page-wrap flex flex-wrap items-start gap-7 pt-2.5 pb-20">
        <nav aria-label="Settings sections" className="flex max-w-full flex-[1_1_220px] flex-col gap-1">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => { setTab(id); setConfirmDelete(false); }}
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
                  <input id="pf-name" type="text" value={form.name} onChange={(e) => edit({ name: e.target.value })} autoComplete="given-name" className={FIELD} />
                </div>
                <div className="flex flex-[1_1_240px] flex-col gap-2">
                  <label htmlFor="pf-user" className="text-sm font-extrabold text-zinc-300">username</label>
                  <input id="pf-user" type="text" value={form.username} onChange={(e) => edit({ username: e.target.value.replace(/\s/g, "") })} autoComplete="username" className={FIELD} />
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
                  district <span className="text-pink">· you can switch once per league season</span>
                </label>
                <select id="pf-district" value={form.district} onChange={(e) => edit({ district: e.target.value })} className={`${FIELD} max-w-[420px]`}>
                  {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-extrabold text-zinc-300">target exam</span>
                <div className="flex flex-wrap gap-2">
                  {EXAM_CHOICES.map((e) => (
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
                <button type="button" onClick={saveProfile} className="min-h-14 cursor-pointer rounded-full bg-lime px-[26px] font-display text-[19px] font-extrabold text-ink shadow-[4px_4px_0_#FF8AD1]">save changes</button>
                {dirty && <span className="text-sm font-bold text-pink">you have unsaved changes</span>}
              </div>
            </div>
          )}

          {tab === "prefs" && (
            <div className={`${PANEL} gap-2`}>
              <div className="mb-3"><Heading plain="how it" accent="feels" /></div>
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
                      onClick={() => togglePref(id)}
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
                  <span className="text-sm text-zinc-400">we&apos;ll ping you once. no spam.</span>
                </span>
                <select id="pf-time" value={prefs.time} onChange={(e) => setPrefs((p) => ({ ...p, time: e.target.value }))} className="rounded-[14px] border-2 border-zinc-800 bg-ink px-3.5 py-2.5 text-base font-bold text-white">
                  {["6:00 AM", "7:00 AM", "8:00 AM", "6:00 PM", "9:00 PM"].map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
          )}

          {tab === "plan" && (
            <div className="anim-in flex flex-col gap-5">
              <div className={`${PANEL} flex-row flex-wrap items-center justify-between gap-[18px]`}>
                <span className="flex flex-col gap-1">
                  <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-400">CURRENT PLAN</span>
                  <span className="font-display text-[52px] leading-none font-extrabold tracking-[-0.05em]">{planName(plan)}</span>
                  <span className="text-[15px] text-zinc-300">
                    {plan.tier === "free"
                      ? "1 free full mock a month · daily drop and league always free"
                      : `${plan.tier === "pro" ? (plan.billing === "year" ? "billed yearly" : "billed monthly") : "one-time, valid until exam day"}${plan.since ? ` · since ${plan.since}` : ""}`}
                  </span>
                </span>
                {plan.tier === "free" ? (
                  <Link href="/pricing" className="flex h-[60px] items-center gap-3 rounded-full bg-lime pr-2 pl-6 font-display text-xl font-extrabold text-ink">
                    go Pro <ArrowCircle size={44} />
                  </Link>
                ) : confirmCancel ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-extrabold">back to Free?</span>
                    <button type="button" autoFocus onClick={() => setConfirmCancel(false)} className={GHOST_BTN}>keep {planName(plan)}</button>
                    <button type="button" onClick={() => { setPlan(FREE_PLAN); setConfirmCancel(false); toast("you're on Free again."); }} className="min-h-11 cursor-pointer rounded-full bg-red-400 px-5 text-sm font-extrabold text-ink">yes, cancel</button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {plan.tier === "pack" && <Link href="/checkout?plan=pro" className="flex min-h-11 items-center rounded-full bg-lime px-5 text-sm font-extrabold text-ink">switch to Pro</Link>}
                    <button type="button" onClick={() => setConfirmCancel(true)} className={GHOST_BTN}>cancel plan</button>
                  </div>
                )}
              </div>
              <div className={`${PANEL} gap-2.5`}>
                <span className="text-xs font-extrabold tracking-[0.14em] text-zinc-400">PAYMENTS &amp; INVOICES</span>
                {plan.tier === "free" ? (
                  <p className="text-base text-zinc-300">No payments yet. When you upgrade, GST invoices show up here.</p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-zinc-800 py-3">
                    <span className="flex flex-col">
                      <span className="font-extrabold">{planName(plan)}{plan.since ? ` · ${plan.since}` : ""}</span>
                      <span className="text-sm text-zinc-400">preview: payments aren&apos;t switched on, so no money was taken and there&apos;s no invoice</span>
                    </span>
                    <span className="font-display text-lg font-extrabold">[YOUR PRICE]</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "account" && (
            <div className="anim-in flex flex-col gap-5">
              <div className={`${PANEL} gap-1`}>
                <div className="mb-2.5"><Heading plain="account" /></div>
                <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-zinc-800 py-3.5">
                  <span className="flex flex-col">
                    <span className="font-extrabold">phone</span>
                    <span className="text-sm text-zinc-400">{maskPhone(profile.phone)}</span>
                  </span>
                  {!phoneStep && <button type="button" onClick={() => { setPhoneStep("number"); setNewPhone(""); setCode(""); setPhoneError(""); }} className={GHOST_BTN}>change</button>}
                </div>
                {phoneStep && (
                  <form
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (phoneStep === "number") {
                        if (newPhone.replace(/\D/g, "").length !== 10) return setPhoneError("enter a 10-digit phone number.");
                        setPhoneError("");
                        setPhoneStep("code");
                        toast("texts aren't connected yet. type any 6 digits.");
                      } else {
                        if (code.replace(/\D/g, "").length !== 6) return setPhoneError("type all 6 digits.");
                        setProfile((p) => ({ ...p, phone: newPhone.replace(/\D/g, "") }));
                        setPhoneStep(null);
                        toast("number changed.");
                      }
                    }}
                    className="anim-in flex flex-col gap-3 border-b-[1.5px] border-zinc-800 py-4"
                  >
                    {phoneStep === "number" ? (
                      <label className="flex flex-col gap-2 text-sm font-extrabold text-zinc-300">
                        new phone number
                        <input type="tel" inputMode="numeric" autoComplete="tel-national" autoFocus value={newPhone} onChange={(e) => { setNewPhone(e.target.value); setPhoneError(""); }} placeholder="98765 43210" aria-invalid={!!phoneError} className={`${FIELD} max-w-[320px]`} />
                      </label>
                    ) : (
                      <label className="flex flex-col gap-2 text-sm font-extrabold text-zinc-300">
                        6-digit code sent to +91 {newPhone.replace(/\D/g, "")}
                        <input type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "")); setPhoneError(""); }} aria-invalid={!!phoneError} className={`${FIELD} max-w-[200px] tracking-[0.3em]`} />
                      </label>
                    )}
                    {phoneError && <span role="alert" className="text-sm font-bold text-pink">{phoneError}</span>}
                    <div className="flex flex-wrap gap-2.5">
                      <button type="submit" className="min-h-11 cursor-pointer rounded-full bg-lime px-5 text-sm font-extrabold text-ink">{phoneStep === "number" ? "send the code" : "verify"}</button>
                      <button type="button" onClick={() => setPhoneStep(null)} className={GHOST_BTN}>cancel</button>
                    </div>
                  </form>
                )}
                <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-zinc-800 py-3.5">
                  <span className="flex flex-col">
                    <span className="font-extrabold">Google</span>
                    <span className="text-sm text-zinc-400">{profile.google ? "connected" : "not connected · you log in with your phone"}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setProfile((p) => ({ ...p, google: !profile.google }));
                      toast(profile.google ? "Google disconnected. you'll log in with your phone." : "Google connected for this preview. real Google sign-in comes with the backend.");
                    }}
                    className={GHOST_BTN}
                  >
                    {profile.google ? "disconnect" : "connect"}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <span className="flex flex-col">
                    <span className="font-extrabold">download my data</span>
                    <span className="text-sm text-zinc-400">everything we store about you, in one file</span>
                  </span>
                  <button type="button" onClick={downloadData} className={GHOST_BTN}>download</button>
                </div>
                <Link href="/" className="mt-3 flex min-h-[52px] items-center self-start rounded-full bg-white px-6 font-display text-[17px] font-extrabold text-ink">log out</Link>
              </div>
              <div className="flex flex-col gap-3 rounded-[32px] border-2 border-red-400 p-[clamp(20px,3vw,34px)]">
                <span className="text-xs font-extrabold tracking-[0.14em] text-red-400">DANGER ZONE</span>
                <p className="text-base text-zinc-300">Deleting your account removes your aura, streaks, stats and league history. It can&apos;t be undone.</p>
                {confirmDelete ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-extrabold">sure? this is permanent.</span>
                    <button type="button" autoFocus onClick={() => setConfirmDelete(false)} className={GHOST_BTN}>keep my account</button>
                    <button type="button" onClick={deleteEverything} className="min-h-12 cursor-pointer rounded-full bg-red-400 px-5 text-[15px] font-extrabold text-ink">yes, delete forever</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-12 cursor-pointer self-start rounded-full border-2 border-red-400 px-5 text-[15px] font-extrabold text-red-400">delete my account</button>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
