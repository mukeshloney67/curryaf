"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { Logo, Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Scene } from "@/design/scenes";
import { authClient, toE164 } from "@/lib/auth-client";

/** Split screen for log in and sign up: form on the left, a living postcard on the right. */
export function AuthFrame({ children, lines, accent }: { children: ReactNode; lines: Record<AccentId, string>; accent?: AccentId }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(accent ? ACCENT_ORDER.indexOf(accent) : 1);
  useEffect(() => {
    if (accent) setI(ACCENT_ORDER.indexOf(accent));
  }, [accent]);
  useEffect(() => {
    if (reduce || accent) return;
    const t = setInterval(() => setI((n) => (n + 1) % 3), 3800);
    return () => clearInterval(t);
  }, [reduce, accent]);
  const id = ACCENT_ORDER[i];

  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10 lg:px-16">
        <Logo />
        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-10">{children}</div>
      </div>
      <div data-accent={id} aria-hidden="true" className="relative hidden overflow-hidden bg-accent-tint transition-colors duration-700 lg:block">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={id} className="absolute inset-x-0 bottom-0 aspect-[400/260]" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
            <Scene id={id} className="w-full" />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-x-0 top-[10%] flex flex-col items-center gap-4 px-10">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={id} initial={{ opacity: 0, y: 16, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} transition={{ type: "spring", stiffness: 320, damping: 26 }} className="relative max-w-[420px] rounded-[28px] bg-white px-7 py-5 text-center shadow-lift">
              <p className={`${ACCENTS[id].voice} text-[clamp(26px,2.6vw,38px)] leading-tight`}>{lines[id]}</p>
              <p className="mt-1 text-sm font-semibold text-mute">{ACCENTS[id].long}</p>
              <span className="absolute -bottom-2.5 left-1/2 size-5 -translate-x-1/2 rotate-45 bg-white" />
            </motion.div>
          </AnimatePresence>
          <Mascot accent={id} mood="talk" size={150} bob />
        </div>
      </div>
    </div>
  );
}

/** Google and phone sign-in, each shown only when the server has it switched on. */
export function SocialButtons({ verb, next = "/home", onPhone, google, phone }: { verb: string; next?: string; onPhone?: () => void; google: boolean; phone: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!google && !phone) return null;
  return (
    <div>
      <div className={`grid grid-cols-1 gap-3 ${google && phone ? "sm:grid-cols-2" : ""}`}>
        {google && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              const r = await authClient.signIn.social({ provider: "google", callbackURL: next, newUserCallbackURL: "/onboarding" }).catch(() => null);
              if (!r || r.error) {
                setBusy(false);
                setError("Google sign-in didn't open. Try again.");
              }
            }}
            className="inline-flex min-h-13 items-center justify-center gap-2.5 rounded-full bg-white text-[15px] font-semibold ring-2 ring-inset ring-night/12 transition hover:ring-night/30 active:scale-[0.98] disabled:opacity-60"
          >
            <Icon name="google" size={20} />
            {verb} with Google
          </button>
        )}
        {phone && onPhone && (
          <button type="button" onClick={onPhone} className="inline-flex min-h-13 items-center justify-center gap-2.5 rounded-full bg-white text-[15px] font-semibold ring-2 ring-inset ring-night/12 transition hover:ring-night/30 active:scale-[0.98]">
            <Icon name="chat" size={20} />
            {verb} with phone
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-sm font-medium text-bad">{error}</p>}
    </div>
  );
}

/** Phone number, then a six-digit code. Indian numbers only. */
export function PhoneSignIn({ onDone, onBack, dev }: { onDone: () => void; onBack: () => void; dev?: boolean }) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const digits = phone.replace(/\D/g, "").slice(-10);
  const send = async () => {
    if (!/^[6-9]\d{9}$/.test(digits)) return setError("Enter a 10-digit Indian mobile number.");
    setBusy(true);
    setError("");
    const r = await authClient.phoneNumber.sendOtp({ phoneNumber: toE164(digits) }).catch(() => null);
    setBusy(false);
    if (!r || r.error) return setError(r?.error?.message ?? "We couldn't send a code. Try again.");
    setSent(true);
  };
  const verify = async () => {
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code.");
    setBusy(true);
    setError("");
    const r = await authClient.phoneNumber.verify({ phoneNumber: toE164(digits), code }).catch(() => null);
    setBusy(false);
    if (!r || r.error) return setError(r?.error?.message ?? "That code didn't work. Check it and try again.");
    onDone();
  };
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (sent) verify();
        else send();
      }}
      className="flex flex-col gap-4"
    >
      {!sent ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="phone" className="text-sm font-semibold">
            Mobile number
          </label>
          <div className="flex items-center gap-2 rounded-control bg-white px-4 ring-2 ring-night/12 ring-inset focus-within:ring-night">
            <span className="font-semibold text-mute">+91</span>
            <input id="phone" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} className="min-h-13 flex-1 bg-transparent text-base outline-none" />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="otp" className="text-sm font-semibold">
            The code we sent to +91 {digits}
          </label>
          <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="min-h-13 rounded-control bg-white px-4 text-xl font-semibold tracking-[0.3em] ring-2 ring-night/12 outline-none ring-inset focus:ring-night" />
          {dev && <p className="text-[13px] text-mute">Development: the code is printed in the terminal running the app.</p>}
        </div>
      )}
      {error && <p className="text-sm font-medium text-bad">{error}</p>}
      <button type="submit" disabled={busy} className="min-h-14 rounded-full bg-night text-[17px] font-semibold text-white disabled:opacity-60">
        {busy ? "One moment…" : sent ? "Verify and continue" : "Send code"}
      </button>
      <button type="button" onClick={sent ? () => (setSent(false), setCode("")) : onBack} className="min-h-11 text-[15px] font-semibold text-mute hover:text-night">
        {sent ? "Use a different number" : "Back"}
      </button>
    </form>
  );
}

export function OrRule() {
  return (
    <div className="my-6 flex items-center gap-4 text-sm text-mute" role="separator">
      <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function PasswordField({ value, onChange, error, label = "Password", autoComplete }: { value: string; onChange: (v: string) => void; error?: string; label?: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="pw" className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id="pw"
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? "pw-e" : undefined}
          className={`min-h-13 w-full rounded-control bg-white pr-14 pl-4 text-base ring-2 ring-inset outline-none focus:ring-night ${error ? "ring-bad" : "ring-night/12"}`}
        />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} className="absolute top-1/2 right-2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-mute hover:bg-night/5">
          <Icon name={show ? "eyeOff" : "eye"} size={20} />
        </button>
      </div>
      {error && (
        <p id="pw-e" className="flex items-center gap-1.5 text-sm font-medium text-bad">
          <Icon name="info" size={16} /> {error}
        </p>
      )}
    </div>
  );
}
