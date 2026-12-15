"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/toast";
import { ArrowCircle, Burst, Chinu, Grain, Logo, Marquee } from "@/components/ui";
import { DISTRICTS } from "@/data/sample";
import { api, errorText, useApi } from "@/lib/api";
import { authClient, toE164 } from "@/lib/auth-client";
import { WithQuery } from "@/lib/query";
import type { Me, PublicInfo } from "@/lib/types";
import { useMe } from "@/lib/user";

type Mode = "signup" | "login";

const RESEND_SECONDS = 30;

const VOID = "#07070A";
const GOAL_EXAMS = ["Patwari", "Naib Tehsildar", "Junior Assistant", "Supervisor", "Constable", "Other"];

/** Only our own pages, never another site. */
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : null);
const GOALS = [
  { id: "chill", label: "chill", sub: "5 Qs a day", color: "#B9A6FF" },
  { id: "serious", label: "locked in", sub: "15 Qs a day", color: "#D4FF3F" },
  { id: "unhinged", label: "unhinged", sub: "30 Qs a day", color: "#FF6A2B" },
];
const AVATARS: [string, string][] = [["pink", "#FF8AD1"], ["lime", "#D4FF3F"], ["blue", "#2F5BFF"], ["orange", "#FF6A2B"], ["lilac", "#B9A6FF"]];

const FIELD = "rounded-[18px] border-2 border-zinc-800 bg-[#07070A] px-[18px] py-4 text-lg font-bold text-white placeholder:text-zinc-500 focus:border-lime focus:shadow-[0_0_0_4px_rgba(212,255,63,0.25)] focus:outline-none";
const LIME_BTN = "flex h-[66px] w-full cursor-pointer items-center justify-between rounded-full bg-lime pr-[9px] pl-[26px] font-display text-[22px] font-extrabold text-[#07070A]";
const LABEL = "text-sm font-extrabold text-zinc-300";

function OtpInput({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  return (
    <div className="grid grid-cols-6 gap-2">
      {value.map((v, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={i === 0}
          aria-label={`Digit ${i + 1}`}
          value={v}
          onChange={(e) => {
            // A paste or SMS autofill drops the whole code into one box: spread it across the boxes.
            // Typing into a filled box gives 2 chars: keep the new one.
            const digits = e.target.value.replace(/\D/g, "");
            const next = [...value];
            if (digits.length > 2) {
              let j = i;
              for (const d of digits) {
                if (j > 5) break;
                next[j++] = d;
              }
              onChange(next);
              refs.current[Math.min(j, 5)]?.focus();
              return;
            }
            const d = digits.slice(-1);
            next[i] = d;
            onChange(next);
            if (d && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value[i] && i > 0) refs.current[i - 1]?.focus();
          }}
          className={`h-[72px] w-full rounded-[18px] border-2 text-center font-display text-[32px] font-extrabold focus:border-pink focus:shadow-[0_0_0_4px_rgba(255,138,209,0.25)] focus:outline-none ${v ? "border-lime bg-[#1A1A22] text-lime" : "border-zinc-800 bg-[#07070A] text-white"}`}
        />
      ))}
    </div>
  );
}

export default function SignupView() {
  return (
    <WithQuery>
      {(query) => {
        const start: Mode = query.get("mode") === "login" ? "login" : "signup";
        return <Signup key={start} start={start} next={safeNext(query.get("next"))} />;
      }}
    </WithQuery>
  );
}

function Signup({ start, next }: { start: Mode; next: string | null }) {
  const router = useRouter();
  const { me, signedIn, mutate } = useMe();
  const { data: info } = useApi<PublicInfo>("/api/public");
  const [mode, setMode] = useState<Mode>(start);
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("#FF8AD1");
  const [exam, setExam] = useState("Patwari");
  const [goal, setGoal] = useState("serious");
  const [district, setDistrict] = useState("Srinagar");
  const [error, setError] = useState("");
  const [resendIn, setResendIn] = useState(RESEND_SECONDS);
  const goal_exams = info?.exams.length ? [...info.exams.filter((e) => e !== "Other"), "Other"] : GOAL_EXAMS;
  const auth = info?.auth ?? me?.auth;
  const home = next ?? "/dashboard";

  // Already signed in: finished accounts go straight in; new ones land on the vibe check.
  useEffect(() => {
    if (!signedIn) return;
    if (signedIn.profile) router.replace(home);
    else setStep(3);
  }, [signedIn, router, home]);

  useEffect(() => {
    if (step !== 2) return;
    const t = setInterval(() => setResendIn((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [step]);

  const isLogin = mode === "login";
  const total = isLogin ? 2 : 3;
  const pct = Math.round((step / total) * 100);
  const shownPhone = phone.trim() || "98765 43210";
  const digits = phone.replace(/\D/g, "").slice(-10);
  const chinuSays = step === 1 ? (isLogin ? "welcome back. we missed you fr." : "bestie, lock in.") : step === 2 ? "no peeking at the group chat." : "ok now give us the vibe.";

  function goTo(n: number) {
    setError("");
    setStep(n);
  }

  function switchMode(m: Mode) {
    setMode(m);
    goTo(1);
  }

  async function sendOtp(resend = false) {
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("enter your 10-digit mobile number.");
      return;
    }
    setBusy(true);
    const { error: e } = await authClient.phoneNumber.sendOtp({ phoneNumber: toE164(digits) });
    setBusy(false);
    if (e) {
      setError(e.status === 429 ? "too many tries. wait a few minutes and go again." : (e.message ?? "couldn't send the code. try again.").toLowerCase());
      return;
    }
    setOtp(["", "", "", "", "", ""]);
    setResendIn(RESEND_SECONDS);
    if (resend) toast("new code sent.");
    else goTo(2);
  }

  async function google() {
    if (!auth?.googleEnabled) {
      toast("Google sign-in isn't switched on yet. Use your phone number.");
      return;
    }
    setBusy(true);
    const { error: e } = await authClient.signIn.social({ provider: "google", callbackURL: `/signup${next ? `?next=${encodeURIComponent(next)}` : ""}` });
    if (e) {
      setBusy(false);
      toast(e.message ?? "Google sign-in didn't work. Try again.");
    }
  }

  async function verify() {
    const code = otp.join("");
    if (code.length !== 6) {
      setError("type all 6 digits.");
      return;
    }
    setBusy(true);
    const { error: e } = await authClient.phoneNumber.verify({ phoneNumber: toE164(digits), code });
    if (e) {
      setBusy(false);
      setError(/expired/i.test(e.message ?? "") ? "that code expired. send a new one." : e.status === 403 || /too many/i.test(e.message ?? "") ? "too many wrong tries. send a new code." : "that code isn't right. check the text and try again.");
      return;
    }
    const fresh = await mutate();
    setBusy(false);
    if (fresh?.signedIn && fresh.profile) router.replace(home);
    else goTo(3);
  }

  async function finish() {
    if (!name.trim()) {
      setError("tell us what to call you.");
      return;
    }
    setBusy(true);
    try {
      const fresh = await api<Me>("/api/me/profile", { body: { name: name.trim(), avatar, district, exam, goal } });
      await mutate(fresh, { revalidate: false });
      toast("+50 aura for joining. welcome in.");
      router.replace(home);
    } catch (e) {
      setBusy(false);
      setError(errorText(e).toLowerCase());
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden text-white" style={{ background: VOID }}>
      <Grain id="grain-signup" opacity={0.1} light />

      {/* Giant outlined background type */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-x-[2%] top-[330px] flex flex-col font-display text-[210px] leading-[0.82] font-extrabold tracking-[-0.08em] whitespace-nowrap text-transparent [-webkit-text-stroke:1.5px_#1F1F27]">
        <span>LOCK IN LOCK IN LOCK IN</span>
        <span className="-ml-[180px]">LOCK IN LOCK IN LOCK IN</span>
        <span>LOCK IN LOCK IN LOCK IN</span>
      </div>

      <div className="relative overflow-hidden border-b-[3px] bg-lime py-[9px] text-[#07070A]" style={{ borderColor: VOID }} aria-hidden="true">
        <Marquee className="font-display text-[15px] font-extrabold tracking-[0.02em] [animation-duration:18s]" text="DARK MODE SUPREMACY ✦ +50 AURA FOR JOINING ✦ NO CAP, IT'S FREE ✦ YOUR DISTRICT NEEDS YOU ✦ STUDY ERA LOADING ✦ WORKS ON 2G ✦" />
      </div>

      <div className="relative mx-auto box-border flex w-full max-w-[1360px] flex-1 flex-col gap-7 px-[clamp(16px,4vw,48px)] pt-[26px] pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <Logo size={26} />
          <span className="flex items-center gap-2 rounded-full border-[1.5px] border-zinc-800 bg-[#0F0F14] px-3.5 py-2 text-[13px] font-bold text-zinc-300">
            <span className="anim-pulse block size-2 rounded-full bg-lime" />
            {info ? `${info.counts.students.toLocaleString("en-IN")} aspirant${info.counts.students === 1 ? "" : "s"} locked in` : "aspirants locked in rn"}
          </span>
        </div>

        <div className="flex flex-wrap items-stretch gap-12">
          {/* ── Left: the hype ── */}
          <section className="relative flex min-w-0 flex-[1_1_520px] flex-col">
            <span className="-rotate-3 self-start rounded-full bg-pink px-3.5 py-1.5 text-[13px] font-extrabold text-[#07070A]">it&apos;s giving main character</span>
            <h1 className="mt-[22px] flex flex-col">
              <span className="font-serif text-[clamp(52px,5.6vw,88px)] leading-[0.9] font-normal italic">no more excuses.</span>
              <span className="anim-flicker -ml-[0.04em] font-display text-[clamp(130px,15vw,230px)] leading-[0.78] font-extrabold tracking-[-0.085em] text-lime [text-shadow:6px_6px_0_#2F5BFF]">lock</span>
              <span className="-ml-[0.04em] font-display text-[clamp(130px,15vw,230px)] leading-[0.78] font-extrabold tracking-[-0.085em] text-transparent [-webkit-text-stroke:3px_#FFFFFF]">
                in<span className="text-pink [-webkit-text-stroke:0]">.</span>
              </span>
            </h1>
            <p className="mt-[26px] max-w-[460px] text-lg leading-normal text-zinc-400">One account. Daily drops, aura, quests and a district to carry. The JKSSB grind, but make it fun.</p>

            <div className="relative mt-[18px] min-h-[300px] flex-1">
              <div className="absolute top-6 left-0 flex items-end gap-1.5">
                <Chinu width={138} outline="#FFFFFF" shades mood="smirk" label="Chinu, the Chinar leaf mascot, wearing sunglasses" className="anim-wiggle" />
                <div className="mb-24 -rotate-3 rounded-[22px_22px_22px_4px] bg-white px-4 py-3 text-[#07070A] shadow-[4px_4px_0_#D4FF3F]" aria-live="polite">
                  <span className="font-display text-[21px] font-extrabold tracking-[-0.02em]">{chinuSays}</span>
                </div>
              </div>
              <span className="absolute top-0 right-[8%] rotate-[7deg] rounded-2xl border-[2.5px] border-white bg-electric px-3.5 py-2 font-display text-lg font-extrabold">dark mode supremacy</span>
              <span className="absolute top-[104px] right-[22%] -rotate-6 rounded-2xl bg-lime px-3.5 py-2 text-[15px] font-extrabold text-[#07070A]">free. no cap.</span>
              <span className="absolute bottom-[26px] left-[4%] -rotate-[4deg] rounded-2xl border-[1.5px] border-pink bg-[#0F0F14] px-3.5 py-2 text-[15px] font-extrabold text-pink">rep your district</span>
              <Burst size={132} fill="#FF8AD1" stroke={VOID} className="absolute! right-[6%] bottom-0">
                <span className="font-display text-[28px] leading-none font-extrabold">+50</span>
                <span className="text-[11px] font-extrabold tracking-[0.06em]">AURA FOR<br />JOINING</span>
              </Burst>
            </div>
          </section>

          {/* ── Right: the form ── */}
          <section className="flex min-w-0 flex-[1_1_500px] items-center justify-center">
            <div className="relative w-full max-w-[540px]">
              <div aria-hidden="true" className="absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-[40px] bg-lime" />
              <div className="relative flex flex-col gap-[22px] rounded-[40px] border-[2.5px] border-lime bg-[#111116] p-[clamp(22px,3vw,36px)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div role="group" aria-label="Sign up or log in" className="flex gap-1 rounded-full border-[1.5px] border-zinc-800 p-1" style={{ background: VOID }}>
                    {(["signup", "login"] as const).map((id) => (
                      <button key={id} type="button" aria-pressed={mode === id} onClick={() => switchMode(id)} className={`min-h-[42px] cursor-pointer rounded-full px-[18px] text-sm font-extrabold ${mode === id ? "bg-lime text-[#07070A]" : "text-zinc-300"}`}>
                        {id === "signup" ? "new here" : "been here"}
                      </button>
                    ))}
                  </div>
                  <span className="font-serif text-xl text-zinc-400 italic">step {step} of {total}</span>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex justify-between text-xs font-extrabold tracking-[0.12em] text-zinc-400">
                    <span>LOADING YOUR ERA<span className="anim-blink">_</span></span>
                    <span className="text-lime">{pct}%</span>
                  </div>
                  <div role="progressbar" aria-label="Sign-up progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-2.5 overflow-hidden rounded-full bg-[#1F1F27]">
                    <div className="h-full rounded-full bg-lime shadow-[0_0_12px_rgba(212,255,63,0.6)] transition-[width] duration-300" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {step === 1 && (
                  <form key="s1" noValidate className="anim-in flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void sendOtp(); }}>
                    <h2 className="font-display text-[50px] leading-[0.95] font-extrabold tracking-[-0.05em]">{isLogin ? "welcome back, legend." : "make it official."}</h2>
                    <button type="button" onClick={google} disabled={busy} aria-disabled={!auth?.googleEnabled} className={`flex h-[62px] cursor-pointer items-center justify-center gap-3 rounded-full bg-white text-[17px] font-extrabold text-[#07070A] disabled:cursor-wait ${auth && !auth.googleEnabled ? "opacity-50" : ""}`}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></svg>
                      Continue with Google
                    </button>
                    {auth && !auth.phoneEnabled ? (
                      <p className="rounded-2xl border-[1.5px] border-dashed border-zinc-700 px-4 py-3 text-sm font-bold text-zinc-300">Phone sign-in is coming soon. Use Google for now.</p>
                    ) : (
                    <>
                    <div className="flex items-center gap-3 font-serif text-xl text-zinc-400 italic">
                      <span className="h-[1.5px] flex-1 bg-zinc-800" />or use your number<span className="h-[1.5px] flex-1 bg-zinc-800" />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label htmlFor="su-phone" className={LABEL}>phone number</label>
                      <div className="flex items-stretch gap-2">
                        <span className="flex items-center rounded-[18px] bg-lime px-4 font-display text-[19px] font-extrabold text-[#07070A]">+91</span>
                        <input id="su-phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" value={phone} onChange={(e) => { setPhone(e.target.value); setError(""); }} aria-invalid={!!error} className={`${FIELD} min-w-0 flex-1 text-xl`} />
                      </div>
                      {error && <span role="alert" className="text-sm font-bold text-pink">{error}</span>}
                    </div>
                    <button type="submit" disabled={busy} className={`${LIME_BTN} shadow-[0_0_0_3px_#111116,0_0_0_5px_#D4FF3F] disabled:cursor-wait disabled:opacity-70`}>
                      {busy ? "sending…" : "send the OTP"} <ArrowCircle size={48} bg={VOID} icon="right" />
                    </button>
                    </>
                    )}
                    {auth && !auth.phoneEnabled && !auth.googleEnabled && (
                      <p role="alert" className="text-sm font-bold text-pink">Sign-in isn't switched on yet. Check back soon.</p>
                    )}
                    <p className="text-[13px] leading-normal text-zinc-400">
                      By continuing you agree to the <Link href="/terms" className="text-white underline">Terms</Link> and <Link href="/privacy" className="text-white underline">Privacy Policy</Link>. No passwords to forget. We never spam. Pinky promise.
                    </p>
                  </form>
                )}

                {step === 2 && (
                  <form key="s2" className="anim-in flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void verify(); }}>
                    <h2 className="flex flex-col">
                      <span className="font-display text-[50px] leading-[0.95] font-extrabold tracking-[-0.05em]">check your texts.</span>
                      <span className="font-serif text-[30px] font-normal text-pink italic">6 digits. no pressure.</span>
                    </h2>
                    <fieldset>
                      <legend className="mb-2.5 text-sm font-extrabold text-zinc-300">
                        sent to +91 {shownPhone}
                        <button type="button" onClick={() => goTo(1)} className="ml-1.5 cursor-pointer text-lime underline">edit</button>
                      </legend>
                      <OtpInput value={otp} onChange={(v) => { setOtp(v); setError(""); }} />
                      {error && <span role="alert" className="mt-2 block text-sm font-bold text-pink">{error}</span>}
                    </fieldset>
                    <span className="text-sm font-semibold text-zinc-400">
                      didn&apos;t get it?{" "}
                      {resendIn > 0 ? (
                        <>resend in <span className="font-display font-extrabold text-white tabular-nums">0:{String(resendIn).padStart(2, "0")}</span></>
                      ) : (
                        <button type="button" disabled={busy} onClick={() => sendOtp(true)} className="cursor-pointer font-extrabold text-lime underline">resend the code</button>
                      )}
                    </span>
                    {auth?.phoneDev && (
                      <span className="rounded-2xl border-[1.5px] border-dashed border-zinc-700 px-4 py-3 text-sm font-bold text-zinc-300">Development mode: no text is sent. The code is printed in the server terminal.</span>
                    )}
                    <button type="submit" disabled={busy} className={`${LIME_BTN} disabled:cursor-wait disabled:opacity-70`}>
                      {busy ? "checking…" : isLogin ? "let me in" : "verify me"} <ArrowCircle size={48} bg={VOID} icon="right" />
                    </button>
                  </form>
                )}

                {step === 3 && (
                  <form key="s3" className="anim-in flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void finish(); }}>
                    <h2 className="flex flex-wrap items-baseline gap-x-3">
                      <span className="font-display text-[50px] leading-[0.95] font-extrabold tracking-[-0.05em]">vibe</span>
                      <span className="font-serif text-[50px] leading-[0.95] font-normal text-lime italic">check.</span>
                    </h2>
                    <div className="flex items-end gap-3.5">
                      <div aria-hidden="true" className="flex size-16 shrink-0 -rotate-6 items-center justify-center rounded-full border-[3px] border-white font-display text-[28px] font-extrabold text-[#07070A]" style={{ background: avatar }}>
                        {(name.trim()[0] ?? "?").toUpperCase()}
                      </div>
                      <div className="flex flex-1 flex-col gap-2">
                        <label htmlFor="su-name" className={LABEL}>what do we call you?</label>
                        <input id="su-name" type="text" autoComplete="given-name" placeholder="your first name" maxLength={40} value={name} onChange={(e) => { setName(e.target.value); setError(""); }} aria-invalid={!!error && !name.trim()} className={FIELD} />
                      </div>
                    </div>
                    <div role="group" aria-label="Avatar colour" className="flex items-center gap-2">
                      <span className="mr-1 text-[13px] font-extrabold text-zinc-400">avatar vibe:</span>
                      {AVATARS.map(([label, c]) => (
                        <button
                          key={label}
                          type="button"
                          aria-label={`${label} avatar`}
                          aria-pressed={avatar === c}
                          onClick={() => setAvatar(c)}
                          className={`size-9 cursor-pointer rounded-full border-2 ${avatar === c ? "scale-110 border-white shadow-[0_0_0_3px_#111116,0_0_0_5px_#FFFFFF]" : "border-zinc-800"}`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-col gap-2">
                      <label htmlFor="su-district" className={LABEL}>rep your district <span className="text-pink">(it counts for the league)</span></label>
                      <select id="su-district" value={district} onChange={(e) => setDistrict(e.target.value)} className={FIELD}>
                        {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <span className={LABEL}>the goal</span>
                      <div className="flex flex-wrap gap-2">
                        {goal_exams.map((e) => (
                          <button key={e} type="button" aria-pressed={exam === e} onClick={() => setExam(e)} className={`min-h-11 cursor-pointer rounded-full border-2 px-4 text-sm font-extrabold ${exam === e ? "-rotate-3 border-pink bg-pink text-[#07070A]" : "border-zinc-700 text-white"}`}>
                            {e}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <span className={LABEL}>how locked in are we?</span>
                      <div className="grid grid-cols-3 gap-2">
                        {GOALS.map((g) => {
                          const on = goal === g.id;
                          return (
                            <button
                              key={g.id}
                              type="button"
                              aria-pressed={on}
                              onClick={() => setGoal(g.id)}
                              className={`flex cursor-pointer flex-col items-start gap-1 rounded-[20px] border-2 p-3.5 text-left ${on ? "-rotate-[1.5deg] text-[#07070A] shadow-[4px_4px_0_#FFFFFF]" : "border-zinc-800 text-white"}`}
                              style={on ? { background: g.color, borderColor: g.color } : { background: VOID }}
                            >
                              <span className="font-display text-[19px] leading-none font-extrabold">{g.label}</span>
                              <span className="text-xs font-bold">{g.sub}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {error && <span role="alert" className="text-sm font-bold text-pink">{error}</span>}
                    <button type="submit" disabled={busy} className={`${LIME_BTN} h-[68px] shadow-[0_0_0_3px_#111116,0_0_0_5px_#FF8AD1] disabled:cursor-wait disabled:opacity-70`}>
                      {busy ? "saving…" : "enter my study era"} <ArrowCircle size={48} bg={VOID} />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        </div>

        <p className="text-center text-xs text-zinc-500">
          CurryAF is an independent practice platform made in J&amp;K, not affiliated with JKSSB. <Link href="/" className="underline">Back to home</Link>
        </p>
      </div>

      <div className="relative overflow-hidden border-t-[3px] bg-pink py-2.5 text-[#07070A]" style={{ borderColor: VOID }} aria-hidden="true">
        <Marquee direction="right" className="font-serif text-[26px] italic" text="no boring PDFs · your district is watching · topper arc loading · it's giving study era ·" />
      </div>
    </div>
  );
}
