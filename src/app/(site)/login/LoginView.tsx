"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { Icon } from "@/design/icons";
import { KineticText } from "@/design/kinetic";
import { Button, Field } from "@/design/ui";
import { AuthFrame, OrRule, PasswordField, PhoneSignIn, SocialButtons } from "@/features/auth/AuthFrame";
import { refresh, useApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import type { PublicInfo } from "@/lib/types";

const LINES = { uk: "Alright? Good to see you.", us: "Hey, welcome back!", au: "G'day! Good to have ya back." };

/** Only same-site paths, so a link can't send people elsewhere after they log in. */
export const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/home");

export function LoginView() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const info = useApi<PublicInfo>("/api/public", { revalidateIfStale: false }).data;
  const [mode, setMode] = useState<"login" | "reset" | "sent" | "phone">("login");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const emailErr = !/^\S+@\S+\.\S+$/.test(email) ? "Enter an email like name@example.com." : "";
  const pwErr = !pw ? "Enter your password." : "";

  const done = async () => {
    await refresh("/api/me");
    router.push(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    setError("");
    if (mode === "login") {
      if (emailErr || pwErr) return;
      setBusy(true);
      const r = await authClient.signIn.email({ email: email.trim(), password: pw }).catch(() => null);
      setBusy(false);
      if (!r || r.error) return setError(r?.error?.status === 429 ? "Too many tries. Wait a few minutes and try again." : "That email and password don't match. Check them, or reset your password.");
      return done();
    }
    if (mode === "reset") {
      if (emailErr) return;
      setBusy(true);
      const r = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/reset-password" }).catch(() => null);
      setBusy(false);
      if (r?.error?.status === 429) return setError("Too many tries. Wait a few minutes and try again.");
      setMode("sent");
    }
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
              If there&apos;s an account for <span className="font-semibold">{email}</span>, a reset link is on its way. It works for an hour.
            </p>
            <Button variant="light" onClick={() => setMode("login")} icon="arrowLeft">
              Back to log in
            </Button>
          </motion.div>
        ) : mode === "phone" ? (
          <motion.div key="phone" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <KineticText as="h1" trigger="mount" pace="title" text="Log in with your phone" className="display-tight text-[clamp(36px,4.4vw,56px)]" />
            <p className="mt-2 mb-8 text-[17px] text-night/75">We&apos;ll text you a six-digit code.</p>
            <PhoneSignIn onDone={done} onBack={() => setMode("login")} dev={info?.auth.phoneDev} />
          </motion.div>
        ) : (
          <motion.div key={mode} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <KineticText as="h1" trigger="mount" pace="title" text={mode === "login" ? "Welcome back" : "Reset your password"} className="display-tight text-[clamp(36px,4.4vw,56px)]" />
            <p className="mt-2 text-[17px] text-night/75">{mode === "login" ? "Pick up right where you left off." : "Enter your email and we'll send you a link."}</p>

            {mode === "login" && info && (info.auth.google || info.auth.phone) && (
              <div className="mt-8">
                <SocialButtons verb="Continue" next={next} google={info.auth.google} phone={info.auth.phone} onPhone={() => setMode("phone")} />
                <OrRule />
              </div>
            )}

            {mode === "reset" && info && !info.auth.email ? (
              <div className="mt-8 flex flex-col gap-4">
                <p className="rounded-2xl bg-warn-tint p-4 text-[15px] text-warn">Password reset by email isn&apos;t switched on yet. Log in with Google or your phone instead, or write to us from the About page and we&apos;ll help.</p>
                <Button variant="light" onClick={() => setMode("login")} icon="arrowLeft">
                  Back to log in
                </Button>
              </div>
            ) : (
              <form noValidate onSubmit={submit} className={`flex flex-col gap-4 ${mode === "reset" || !(info?.auth.google || info?.auth.phone) ? "mt-8" : ""}`}>
                <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={tried ? emailErr : ""} />
                {mode === "login" && (
                  <>
                    <PasswordField value={pw} onChange={setPw} error={tried ? pwErr : ""} autoComplete="current-password" />
                    <button
                      type="button"
                      onClick={() => {
                        setMode("reset");
                        setTried(false);
                        setError("");
                      }}
                      className="self-start text-sm font-semibold underline decoration-2 underline-offset-4"
                    >
                      Forgot password?
                    </button>
                  </>
                )}
                {error && (
                  <p role="alert" className="flex items-center gap-2 rounded-2xl bg-bad-tint p-3 text-[15px] font-medium text-bad">
                    <Icon name="info" size={18} /> {error}
                  </p>
                )}
                <Button type="submit" size="lg" block disabled={busy} className="mt-2">
                  {busy ? (mode === "login" ? "Logging in…" : "Sending…") : mode === "login" ? "Log in" : "Send reset link"}
                </Button>
                {mode === "reset" && (
                  <Button variant="ghost" onClick={() => setMode("login")}>
                    Back to log in
                  </Button>
                )}
              </form>
            )}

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
