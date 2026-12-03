"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useMe } from "@/lib/user";
import type { SignedInMe } from "@/lib/types";

type Student = SignedInMe & { profile: NonNullable<SignedInMe["profile"]> };

/**
 * For pages that need a finished account. Signed-out visitors go to sign-in and come back;
 * accounts without a profile finish the vibe check first.
 */
export default function Gate({ children, fallback }: { children: (me: Student) => ReactNode; fallback?: ReactNode }) {
  const { me, signedIn } = useMe();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (!me) return;
    const next = encodeURIComponent(path + window.location.search);
    if (!signedIn) router.replace(`/signup?mode=login&next=${next}`);
    else if (!signedIn.profile) router.replace(`/signup?next=${next}`);
  }, [me, signedIn, router, path]);
  if (!signedIn?.profile) return <>{fallback ?? <div className="min-h-screen" aria-busy="true" />}</>;
  return <>{children(signedIn as Student)}</>;
}
