import type { Metadata } from "next";
import LegalView from "@/components/LegalView";

export const metadata: Metadata = {
  title: "Refund policy",
  description: "When and how to get a refund for CurryAF Pro or an exam pack, and how long it takes.",
};

export default function Page() {
  return <LegalView id="refunds" />;
}
