import type { Metadata } from "next";
import LegalView from "@/components/LegalView";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What CurryAF collects, why, who it's shared with, and how to download or delete your data.",
};

export default function Page() {
  return <LegalView id="privacy" />;
}
