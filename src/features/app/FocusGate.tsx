"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppGate } from "./AppShell";

/** Onboarding only needs a signed-in account; lesson sessions need a finished learner profile. */
export function FocusGate({ children }: { children: ReactNode }) {
  const path = usePathname();
  return <AppGate onboarding={path.startsWith("/onboarding")}>{children}</AppGate>;
}
