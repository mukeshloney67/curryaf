import type { Metadata } from "next";
import LegalView from "@/components/LegalView";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The rules for using CurryAF: fair play in the District League, content accuracy, subscriptions, and our independence from JKSSB.",
};

export default function Page() {
  return <LegalView id="terms" />;
}
