import type { ReactNode } from "react";
import { FocusGate } from "@/features/app/FocusGate";

/** Full-screen flows without navigation: onboarding and lesson sessions. */
export default function FocusLayout({ children }: { children: ReactNode }) {
  return <FocusGate>{children}</FocusGate>;
}
