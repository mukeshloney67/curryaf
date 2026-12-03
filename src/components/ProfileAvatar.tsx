"use client";

import Link from "next/link";
import { initialOf, useMe, useProfile } from "@/lib/user";

/** The round initial in the top bar. Opens the profile page. */
export default function ProfileAvatar({ color }: { color?: string }) {
  const [profile] = useProfile();
  return (
    <Link href="/profile" aria-label="Your profile" className="flex size-11 items-center justify-center rounded-full border-[3px] border-white font-display text-lg font-extrabold text-ink" style={{ background: color ?? profile.avatar }}>
      {initialOf(profile.name)}
    </Link>
  );
}

const PILL = "flex min-h-11 items-center rounded-full bg-lime px-5 font-display text-base font-extrabold text-ink";

/** The right end of the public top bar: "start free" for visitors, the dashboard and avatar once signed in. */
export function NavAccount() {
  const { signedIn, profile } = useMe();
  if (signedIn && profile) {
    return (
      <span className="flex items-center gap-2.5">
        <Link href="/dashboard" className={PILL}>dashboard</Link>
        <ProfileAvatar />
      </span>
    );
  }
  // Signed-in students who never finished sign-up pick up where they left off.
  return <Link href="/signup" className={PILL}>{signedIn ? "finish sign-up" : "start free"}</Link>;
}

/** The landing page's version: "Log in" and "start free" for visitors, the dashboard and avatar once signed in. */
export function LandingAccount() {
  const { signedIn, profile } = useMe();
  const dark = "flex min-h-12 items-center rounded-full bg-ink px-[22px] font-display text-[17px] font-extrabold text-white shadow-[4px_4px_0_#D4FF3F]";
  if (signedIn && profile) {
    return (
      <div className="flex items-center gap-2.5">
        <Link href="/dashboard" className={dark}>my dashboard</Link>
        <ProfileAvatar />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2.5">
      {!signedIn && <Link href="/signup?mode=login" className="flex min-h-11 items-center px-3 text-[15px] font-bold">Log in</Link>}
      <Link href="/signup" className={dark}>{signedIn ? "finish sign-up" : "start free"}</Link>
    </div>
  );
}
