import type { ReactNode } from "react";
import { AppShell } from "@/features/app/AppShell";

/** The signed-in app: header, accent bar, tab bar, and the learner's data. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
