"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Button, Field } from "@/design/ui";
import { AuthFrame, OrRule, PasswordField, PhoneSignIn, SocialButtons } from "@/features/auth/AuthFrame";
import { refresh, useApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { track } from "@/lib/track";
import type { PublicInfo } from "@/lib/types";
import { KineticText } from "@/design/kinetic";

const LINES = { uk: "Lovely to meet you.", us: "Hey! Glad you're here.", au: "Welcome aboard, mate." };

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) s++;
  return s;
}
const STRENGTH = ["Too short", "Weak", "Okay", "Strong", "Very strong"];

export function JoinView({ initial }: { initial: AccentId | null }) {
  const router = useRouter();
  const [accent, setAccent] = useState<AccentId | null>(initial);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [agree, setAgree] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const s = strength(pw);
  const errs = {
    name: !name.trim() ? "What should we call you?" : "",
    email: !/^\S+@\S+\.\S+$/.test(email) ? "Enter an email like name@example.com." : "",
    pw: pw.length < 8 ? "Use at least 8 characters." : "",
    agree: !agree ? "Please agree to the terms to continue." : "",
  };

  const [error, setError] = useState("");
  const [phone, setPhone] = useState(false);
  const info = useApi<PublicInfo>("/api/public", { revalidateIfStale: false }).data;
  const onboarding = `/onboarding${accent ? `?accent=${accent}` : ""}`;

  const welcome = async () => {
    track("sign_up", { method: phone ? "phone" : "email" });
    await refresh("/api/me");
    router.push(onboarding);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    setError("");
    if (Object.values(errs).some(Boolean)) return;
    setBusy(true);
    const r = await authClient.signUp.email({ email: email.trim(), password: pw, name: name.trim() }).catch(() => null);
    setBusy(false);
    if (!r || r.error) {
      const code = r?.error?.code ?? "";
      return setError(
        /USER_ALREADY_EXISTS|EXISTS/i.test(code) ? "There's already an account with that email. Log in instead, or reset your password."
          : r?.error?.status === 429 ? "Too many tries. Wait a few minutes and try again."
          : (r?.error?.message ?? "We couldn't create your account. Try again."),
      );
    }
    await welcome();
  };

  return (
    <AuthFrame lines={LINES} accent={accent ?? undefined}>
      <KineticText as="h1" trigger="mount" pace="title" text="Create your account" className="display-tight text-[clamp(36px,4.4vw,56px)]" />
      <p className="mt-2 text-[17px] text-night/75">Free to start. Takes about a minute.</p>

      <fieldset className="mt-7">
        <legend className="mb-2 text-sm font-semibold">I want to sound…</legend>
        <div className="grid grid-cols-3 gap-2">
          {ACCENT_ORDER.map((id) => {
            const on = accent === id;
            return (
              <button
                key={id}
                type="button"
                data-accent={id}
                aria-pressed={on}
                onClick={() => setAccent(on ? null : id)}
                className={`flex flex-col items-center gap-1.5 rounded-[20px] px-2 py-3 text-center ring-2 ring-inset transition ${on ? "bg-accent text-on-accent ring-accent" : "bg-white ring-night/10 hover:ring-night/25"}`}
              >
                <AccentBadge id={id} size={34} />
                <span className="text-[13px] font-semibold">{ACCENTS[id].name}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[13px] text-mute">{accent ? "You can add the others later." : "Skip this to explore all three."}</p>
      </fieldset>

      {phone ? (
        <div className="mt-6">
          <PhoneSignIn onDone={welcome} onBack={() => setPhone(false)} dev={info?.auth.phoneDev} />
        </div>
      ) : (
        <>
      {info && (info.auth.google || info.auth.phone) && (
        <div className="mt-6">
          <SocialButtons verb="Sign up" next={onboarding} google={info.auth.google} phone={info.auth.phone} onPhone={() => setPhone(true)} />
          <OrRule />
        </div>
      )}

      <form noValidate onSubmit={submit} className={`flex flex-col gap-4 ${info && !(info.auth.google || info.auth.phone) ? "mt-6" : ""}`}>
        <Field label="First name" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} error={tried ? errs.name : ""} />
        <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={tried ? errs.email : ""} />
        <div>
          <PasswordField value={pw} onChange={setPw} error={tried ? errs.pw : ""} autoComplete="new-password" />
          {pw && (
            <div className="mt-2 flex items-center gap-3" aria-live="polite">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < s ? (s <= 1 ? "bg-bad" : s === 2 ? "bg-warn" : "bg-good") : "bg-night/10"}`} />
                ))}
              </div>
              <span className="text-[13px] font-semibold text-mute">{STRENGTH[s]}</span>
            </div>
          )}
        </div>
        <label className="flex cursor-pointer items-start gap-3 text-[15px]">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="peer sr-only" aria-invalid={(tried && !!errs.agree) || undefined} />
          <span className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-lg ring-2 ring-inset transition peer-focus-visible:outline-3 peer-focus-visible:outline-aura ${agree ? "bg-night text-white ring-night" : tried && errs.agree ? "ring-bad" : "ring-night/20"}`}>
            {agree && <Icon name="check" size={16} />}
          </span>
          <span>
            I agree to the{" "}
            <Link href="/terms" className="font-semibold underline underline-offset-2">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-semibold underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {tried && errs.agree && <p className="-mt-2 text-sm font-medium text-bad">{errs.agree}</p>}
        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-2xl bg-bad-tint p-3 text-[15px] font-medium text-bad">
            <Icon name="info" size={18} /> {error}
          </p>
        )}
        <Button type="submit" size="lg" block disabled={busy} className="mt-2">
          {busy ? "Creating your account…" : "Create account"}
        </Button>
      </form>
        </>
      )}
      <p className="mt-8 text-[15px] text-night/75">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-night underline decoration-2 underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthFrame>
  );
}
