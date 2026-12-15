import type { Metadata } from "next";
import { LegalPage } from "@/features/site/legal";

export const metadata: Metadata = { title: "Terms of Service · CurryAF" };

export default function TermsPage() {
  return <LegalPage doc="terms" />;
}
