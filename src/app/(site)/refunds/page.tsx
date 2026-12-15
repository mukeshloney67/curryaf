import type { Metadata } from "next";
import { LegalPage } from "@/features/site/legal";

export const metadata: Metadata = { title: "Refund Policy · CurryAF" };

export default function RefundsPage() {
  return <LegalPage doc="refunds" />;
}
