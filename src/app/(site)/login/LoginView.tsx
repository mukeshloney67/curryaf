"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { Icon } from "@/design/icons";
import { Button, Field } from "@/design/ui";
import { AuthFrame, OrRule, PasswordField, SocialButtons } from "@/features/auth/AuthFrame";
import { signInDemo } from "@/prototype/store";
import { KineticText } from "@/design/kinetic";

const LINES = { uk: "Alright? Good to see you.", us: "Hey, welcome back!", au: "G'day! Good to have ya back." };

export function LoginView() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "reset" | "sent">("login");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const emailErr = !/^\S+@\S+\.\S+$/.test(email) ? "Enter an email like name@example.com." : "";
  const pwErr = pw.length < 6 ? "Passwords are at least 6 characters." : "";

  const go = () => {
    setBusy(true);
    setTimeout(() => {
      signInDemo({ fresh: false });
      router.push("/home");
    }, 700);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (mode === "login" && !emailErr && !pwErr) go();
    if (mode === "reset" && !emailErr) setMode("sent");
  };

  return (
    <AuthFrame lines={LINES}>
      <AnimatePresence mode="wait" initial={false}>
        {mode === "sent" ? (
          <motion.div key="sent" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-start gap-4">
            <span className="inline-flex size-16 items-center justify-center rounded-full bg-good-tint text-good">
              <Icon name="mail" size={30} />
            </span>
            <h1 className="display-tight text-[clamp(34px,4vw,48px)]">Check your inbox</h1>
            <p className="text-[17px] leading-relaxed text-night/75">
              If there's an account for <span className="font-semibold">{email}</span>, a reset link is on its way. It works for 30 minutes.
            </p>
            <p className="text-sm text-mute">Preview only: no email is sent.</p>
            <Button variant="light" onClick={() => setMode("login")} icon="arrowLeft">
              Back to log in
            </Button>
          </motion.div>
        ) : (
          <motion.div key={mode} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <KineticText as="h1" trigger="mount" pace="title" text={mode === "login" ? "Welcome back" : "Reset your password"} className="display-tight text-[clamp(36px,4.4vw,56px)]" />
            <p className="mt-2 text-[17px] text-night/75">{mode === "login" ? "Pick up right where you left off." : "Enter your email and we'll send you a link."}</p>

            {mode === "login" && (
              <div className="mt-8">
                <SocialButtons verb="Continue" onPick={go} />
                <OrRule />
              </div>
            )}

            <form noValidate onSubmit={submit} className={`flex flex-col gap-4 ${mode === "reset" ? "mt-8" : ""}`}>
              <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={tried ? emailErr : ""} />
              {mode === "login" && (
                <>
                  <PasswordField value={pw} onChange={setPw} error={tried ? pwErr : ""} autoComplete="current-password" />
                  <button type="button" onClick={() => { setMode("reset"); setTried(false); }} className="self-start text-sm font-semibold underline decoration-2 underline-offset-4">
                    Forgot password?
                  </button>
                </>
              )}
              <Button type="submit" size="lg" block disabled={busy} className="mt-2">
                {busy ? "Logging in…" : mode === "login" ? "Log in" : "Send reset link"}
              </Button>
              {mode === "reset" && (
                <Button variant="ghost" onClick={() => setMode("login")}>
                  Back to log in
                </Button>
              )}
            </form>

            {mode === "login" && (
              <p className="mt-8 text-[15px] text-night/75">
                New here?{" "}
                <Link href="/join" className="font-semibold text-night underline decoration-2 underline-offset-4">
                  Create an account
                </Link>
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </AuthFrame>
  );
}
