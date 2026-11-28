"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowCircle, Burst, Chinu, Grain, Logo } from "@/components/ui";
import { DISTRICTS } from "@/data/sample";

type Mode = "signup" | "login";

const GOAL_EXAMS = ["Patwari", "Naib Tehsildar", "Junior Assistant", "Supervisor", "Constable", "Other"];
const GOALS = [
  { id: "chill", label: "chill", sub: "5 Qs a day", color: "#B9A6FF" },
  { id: "serious", label: "locked in", sub: "15 Qs a day", color: "#D4FF3F" },
  { id: "unhinged", label: "unhinged", sub: "30 Qs a day", color: "#FF6A2B" },
];

const FIELD = "focus:outline-[3px] focus:outline-offset-2 focus:outline-electric";
const PRIMARY_BTN = "flex h-[66px] cursor-pointer items-center justify-between rounded-full bg-ink pr-[9px] pl-[26px] font-display text-[22px] font-extrabold text-white shadow-[5px_5px_0_#D4FF3F]";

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
          maxLength={1}
          aria-label={`Digit ${i + 1}`}
          value={v}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, "").slice(-1);
            const next = [...value];
            next[i] = d;
            onChange(next);
            if (d && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value[i] && i > 0) refs.current[i - 1]?.focus();
          }}
          className={`h-[72px] w-full rounded-[18px] border-[3px] border-ink text-center font-display text-[32px] font-extrabold text-ink focus:shadow-[0_0_0_4px_#2F5BFF] focus:outline-none ${v ? "bg-lime" : "bg-white"}`}
        />
      ))}
    </div>
  );
}

export default function SignupView() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signup");
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [exam, setExam] = useState("Patwari");
  const [goal, setGoal] = useState("serious");

  const stepNames = mode === "signup" ? ["1 · you", "2 · verify", "3 · vibe check"] : ["1 · you", "2 · verify"];
  const shownPhone = phone.trim() || "98765 43210";

  function verify() {
    // Front-end only for now: any code moves on. Real OTP check comes with the backend.
    if (mode === "signup") setStep(3);
    else router.push("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-wrap overflow-hidden bg-ink text-ink">
      {/* ── Left: brand panel ── */}
      <section className="relative flex min-w-0 flex-[1_1_560px] flex-col overflow-hidden bg-electric px-[clamp(20px,4vw,56px)] pt-8 pb-12 text-white">
        <Grain id="grain-signup" opacity={0.22} />
        <Logo size={26} className="relative" />

        <div className="relative mt-[60px] flex flex-col">
          <span className="font-serif text-[clamp(56px,6vw,96px)] leading-[0.9] italic">enter your</span>
          <span className="font-display text-[clamp(110px,12vw,200px)] leading-[0.8] font-extrabold tracking-[-0.08em] text-lime">study</span>
          <span className="font-display text-[clamp(110px,12vw,200px)] leading-[0.8] font-extrabold tracking-[-0.08em] text-transparent [-webkit-text-stroke:3px_#FFFFFF]">era.</span>
        </div>

        <div className="relative mt-[30px] min-h-[340px] flex-1">
          <div className="absolute top-2.5 left-0 flex items-end gap-1.5">
            <Chinu width={130} mood="big" className="anim-wiggle" />
            <div className="relative mb-[90px] -rotate-3 rounded-[22px_22px_22px_4px] border-[3px] border-ink bg-white px-4 py-3 text-ink shadow-[4px_4px_0_#0B0B0F]">
              <span className="font-display text-[22px] font-extrabold tracking-[-0.02em]">bestie, lock in.</span>
            </div>
          </div>
          <span className="absolute top-0 right-[6%] rotate-[7deg] rounded-2xl border-[3px] border-ink bg-lime px-3.5 py-2 font-display text-xl font-extrabold text-ink shadow-[4px_4px_0_#0B0B0F]">free. no cap.</span>
          <span className="absolute top-[120px] right-[18%] -rotate-6 rounded-2xl border-[3px] border-ink bg-pink px-3.5 py-2 text-base font-extrabold text-ink">your district needs you</span>
          <span className="absolute bottom-10 left-[4%] -rotate-[4deg] rounded-2xl bg-ink px-3.5 py-2 text-base font-extrabold text-lime">works on 2G, even in Gurez</span>
          <Burst size={128} className="absolute! right-[8%] bottom-5">
            <span className="font-display text-[22px] leading-none font-extrabold">+50</span>
            <span className="text-[11px] font-extrabold tracking-[0.06em]">AURA FOR<br />JOINING</span>
          </Burst>
        </div>
      </section>

      {/* ── Right: form ── */}
      <section className="flex min-w-0 flex-[1_1_520px] flex-col justify-center bg-cream px-[clamp(20px,4vw,64px)] pt-10 pb-12">
        <div className="mx-auto flex w-full max-w-[520px] flex-col gap-[22px]">
          <div className="flex gap-1.5 self-start rounded-full border-[2.5px] border-ink bg-white p-[5px]" role="group" aria-label="Sign up or log in">
            {(["signup", "login"] as const).map((id) => (
              <button key={id} type="button" onClick={() => { setMode(id); setStep(1); }} aria-pressed={mode === id} className={`min-h-[42px] cursor-pointer rounded-full px-5 text-[15px] font-extrabold ${mode === id ? "bg-ink text-lime" : "text-ink"}`}>
                {id === "signup" ? "sign up" : "log in"}
              </button>
            ))}
          </div>

          <ol className="flex gap-2" aria-label="Steps">
            {stepNames.map((label, i) => {
              const n = i + 1;
              const cls = n === step ? "bg-ink text-white border-ink" : n < step ? "bg-lime border-ink" : "text-zinc-600 border-zinc-400";
              return (
                <li key={label} aria-current={n === step ? "step" : undefined} className={`flex-1 rounded-full border-[2.5px] px-1.5 py-2 text-center text-[13px] font-extrabold ${cls}`}>{label}</li>
              );
            })}
          </ol>

          {step === 1 && (
            <form key="s1" className="anim-in flex flex-col gap-[18px]" onSubmit={(e) => { e.preventDefault(); setStep(2); }}>
              <h1 className="font-display text-[54px] leading-[0.95] font-extrabold tracking-[-0.05em]">{mode === "signup" ? "make it official." : "welcome back, legend."}</h1>
              <button type="button" onClick={() => setStep(2)} className="flex h-16 cursor-pointer items-center justify-center gap-3 rounded-full border-[3px] border-ink bg-white text-lg font-extrabold text-ink shadow-hard">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></svg>
                Continue with Google
              </button>
              <div className="flex items-center gap-3 font-serif text-[22px] italic">
                <span className="h-0.5 flex-1 bg-ink" />or<span className="h-0.5 flex-1 bg-ink" />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="phone" className="text-[15px] font-extrabold">your number</label>
                <div className="flex items-center overflow-hidden rounded-[20px] border-[3px] border-ink bg-white focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-electric">
                  <span className="flex self-stretch items-center border-r-[3px] border-ink bg-lime px-3.5 text-lg font-extrabold">+91</span>
                  <input id="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} className="min-w-0 flex-1 bg-transparent px-4 py-[18px] text-xl font-bold text-ink outline-none" />
                </div>
              </div>
              <button type="submit" className={PRIMARY_BTN}>
                send the OTP <ArrowCircle size={48} bg="#D4FF3F" color="#0B0B0F" icon="right" />
              </button>
              <p className="text-[13px] leading-normal text-zinc-700">
                By continuing you agree to the <a href="#" className="underline">Terms</a> and <a href="#" className="underline">Privacy Policy</a>. We never spam. Pinky promise.
              </p>
            </form>
          )}

          {step === 2 && (
            <form key="s2" className="anim-in flex flex-col gap-[18px]" onSubmit={(e) => { e.preventDefault(); verify(); }}>
              <h1 className="flex flex-col">
                <span className="font-display text-[54px] leading-[0.95] font-extrabold tracking-[-0.05em]">check your texts.</span>
                <span className="font-serif text-[32px] font-normal italic">6 digits. no pressure.</span>
              </h1>
              <fieldset>
                <legend className="mb-2 text-[15px] font-extrabold">OTP sent to +91 {shownPhone}</legend>
                <OtpInput value={otp} onChange={setOtp} />
              </fieldset>
              <span className="text-sm font-semibold">
                didn't get it? <button type="button" className="cursor-pointer text-sm font-extrabold text-ink underline">resend in 0:27</button>
              </span>
              <button type="submit" className={PRIMARY_BTN}>
                verify me
                <span className="flex size-12 items-center justify-center rounded-full bg-lime text-ink">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
                </span>
              </button>
              <button type="button" onClick={() => setStep(1)} className="cursor-pointer self-start font-serif text-[22px] text-ink italic">← wrong number?</button>
            </form>
          )}

          {step === 3 && (
            <form key="s3" className="anim-in flex flex-col gap-[18px]" onSubmit={(e) => { e.preventDefault(); router.push("/dashboard"); }}>
              <h1 className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-display text-[54px] leading-[0.95] font-extrabold tracking-[-0.05em]">vibe</span>
                <span className="font-serif text-[54px] leading-[0.95] font-normal italic">check.</span>
              </h1>
              <div className="flex flex-col gap-2">
                <label htmlFor="name" className="text-[15px] font-extrabold">what do we call you?</label>
                <input id="name" type="text" autoComplete="given-name" placeholder="your first name" className={`rounded-[20px] border-[3px] border-ink bg-white p-4 text-[19px] font-bold text-ink ${FIELD}`} />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="district" className="text-[15px] font-extrabold">rep your district <span className="font-semibold">(this is for the league, it matters)</span></label>
                <select id="district" className={`rounded-[20px] border-[3px] border-ink bg-white p-4 text-[19px] font-bold text-ink ${FIELD}`}>
                  {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-[15px] font-extrabold">what's the goal?</legend>
                <div className="flex flex-wrap gap-2">
                  {GOAL_EXAMS.map((e) => (
                    <button key={e} type="button" onClick={() => setExam(e)} aria-pressed={exam === e} className={`min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-4 text-sm font-extrabold text-ink ${exam === e ? "-rotate-3 bg-pink shadow-hard-sm" : "bg-white"}`}>{e}</button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-[15px] font-extrabold">how locked in are we?</legend>
                <div className="grid grid-cols-3 gap-2">
                  {GOALS.map((g) => {
                    const on = goal === g.id;
                    return (
                      <button key={g.id} type="button" onClick={() => setGoal(g.id)} aria-pressed={on} className={`flex cursor-pointer flex-col items-start gap-1 rounded-[20px] border-[3px] border-ink p-3.5 text-left text-ink ${on ? "-rotate-[1.5deg] shadow-[4px_4px_0_#0B0B0F]" : "bg-white"}`} style={on ? { background: g.color } : undefined}>
                        <span className="font-display text-xl leading-none font-extrabold">{g.label}</span>
                        <span className="text-xs font-bold">{g.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <button type="submit" className="flex h-[68px] cursor-pointer items-center justify-between rounded-full border-[3px] border-ink bg-lime pr-[9px] pl-[26px] font-display text-[22px] font-extrabold text-ink shadow-hard">
                start my study era <ArrowCircle size={48} />
              </button>
            </form>
          )}

          <p className="text-xs text-zinc-600">
            An independent practice platform, not affiliated with JKSSB. <Link href="/" className="underline">Back to home</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
