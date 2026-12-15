import type { Metadata } from "next";
import { Settings } from "@/features/account/Settings";

export const metadata: Metadata = { title: "Settings · CurryAF" };

export default function Page() {
  return <Settings />;
}
