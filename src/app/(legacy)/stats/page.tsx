import type { Metadata } from "next";
import StatsView from "./StatsView";

export const metadata: Metadata = {
  title: "My stats",
  description: "Your CurryAF progress: daily drop scores, accuracy by subject, practice streaks and topic-by-topic strengths.",
};

export default function Page() {
  return <StatsView />;
}
