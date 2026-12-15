import type { ReactNode } from "react";
import { AuthGate } from "@/features/app/AppShell";

/** Full-screen flows without navigation: onboarding and lesson sessions. */
export default function FocusLayout({ children }: { children: ReactNode }) {
  return <AuthGate>{children}</AuthGate>;
}
