import type { ReactNode } from "react";
import { AppShell } from "@/features/app/AppShell";

/** Signed-in prototype screens. Uses the prototype session only, never the real sign-in. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
