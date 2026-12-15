import type { Metadata } from "next";
import { LegalPage } from "@/features/site/legal";

export const metadata: Metadata = { title: "Privacy Policy · CurryAF" };

export default function PrivacyPage() {
  return <LegalPage doc="privacy" />;
}
