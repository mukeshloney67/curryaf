"use client";

import Link from "next/link";
import { initialOf, useProfile } from "@/lib/user";

/** The round initial in the top bar. Opens the profile page. */
export default function ProfileAvatar({ color }: { color?: string }) {
  const [profile] = useProfile();
  return (
    <Link href="/profile" aria-label="Your profile" className="flex size-11 items-center justify-center rounded-full border-[3px] border-white font-display text-lg font-extrabold text-ink" style={{ background: color ?? profile.avatar }}>
      {initialOf(profile.name)}
    </Link>
  );
}
