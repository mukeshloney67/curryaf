"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/design/icons";
import { Button, ButtonLink } from "@/design/ui";
import { AuthFrame, PasswordField } from "@/features/auth/AuthFrame";
import { authClient } from "@/lib/auth-client";

const LINES = { uk: "Fresh start, sorted.", us: "New password, who dis?", au: "Too easy. Back in a sec." };

/** Where the reset email's link lands: choose a new password. */
export function ResetView() {
  const params = useSearchParams();
  const token = params.get("token");
  const linkError = params.get("error");
  const [pw, setPw] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const pwErr = pw.length < 8 ? "Use at least 8 characters." : "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (pwErr || !token) return;
    setBusy(true);
    const r = await authClient.resetPassword({ newPassword: pw, token }).catch(() => null);
    setBusy(false);
    if (!r || r.error) return setError("That link has expired or was already used. Ask for a new one from the log in page.");
    setDone(true);
  };

  return (
    <AuthFrame lines={LINES}>
      {done ? (
        <div className="flex flex-col items-start gap-4">
          <span className="inline-flex size-16 items-center justify-center rounded-full bg-good-tint text-good">
            <Icon name="check" size={30} />
          </span>
          <h1 className="display-tight text-[clamp(34px,4vw,48px)]">Password changed</h1>
          <p className="text-[17px] text-night/75">You&apos;re all set. Log in with your new password.</p>
          <ButtonLink href="/login" size="lg">
            Log in
          </ButtonLink>
        </div>
      ) : !token || linkError ? (
        <div className="flex flex-col items-start gap-4">
          <h1 className="display-tight text-[clamp(34px,4vw,48px)]">That link doesn&apos;t work</h1>
          <p className="text-[17px] text-night/75">Reset links last an hour and work once. Ask for a fresh one and use the newest email.</p>
          <ButtonLink href="/login" size="lg" variant="light" icon="arrowLeft">
            Back to log in
          </ButtonLink>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <h1 className="display-tight text-[clamp(34px,4.4vw,56px)]">Choose a new password</h1>
          <p className="-mt-2 mb-4 text-[17px] text-night/75">At least 8 characters. You&apos;ll be logged out everywhere else.</p>
          <PasswordField value={pw} onChange={setPw} label="New password" error={tried ? pwErr : ""} autoComplete="new-password" />
          {error && (
            <p role="alert" className="rounded-2xl bg-bad-tint p-3 text-[15px] font-medium text-bad">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" block disabled={busy}>
            {busy ? "Saving…" : "Save new password"}
          </Button>
        </form>
      )}
    </AuthFrame>
  );
}
