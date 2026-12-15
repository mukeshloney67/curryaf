import type { Metadata } from "next";
import { Challenges } from "@/features/practice/Challenges";

export const metadata: Metadata = { title: "Daily challenges · CurryAF" };

export default function ChallengesPage() {
  return <Challenges />;
}
