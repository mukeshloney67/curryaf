"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { Button, Field } from "@/design/ui";
import { AuthFrame, OrRule, PasswordField, SocialButtons } from "@/features/auth/AuthFrame";
import { setProto, signInDemo } from "@/prototype/store";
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

  const create = (n?: string) => {
    setBusy(true);
    setTimeout(() => {
      signInDemo({ fresh: true, name: (n ?? name.trim().split(" ")[0]) || "Maya" });
      if (accent) setProto({ accent, exploreAll: false });
      router.push(`/onboarding${accent ? `?accent=${accent}` : ""}`);
    }, 700);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errs).some(Boolean)) return;
    create();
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

      <div className="mt-6">
        <SocialButtons verb="Sign up" onPick={() => create("Maya")} />
        <OrRule />
      </div>

      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Field label="First name" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} error={tried ? errs.name : ""} />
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
        <Button type="submit" size="lg" block disabled={busy} className="mt-2">
          {busy ? "Creating your account…" : "Create account"}
        </Button>
      </form>
      <p className="mt-8 text-[15px] text-night/75">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-night underline decoration-2 underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthFrame>
  );
}
