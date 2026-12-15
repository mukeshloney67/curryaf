import type { Metadata } from "next";
import { Speaking } from "@/features/practice/Speaking";

export const metadata: Metadata = { title: "Speaking · CurryAF" };

export default function SpeakingPage() {
  return <Speaking />;
}
