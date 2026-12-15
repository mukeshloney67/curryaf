import type { Metadata } from "next";
import { Leaderboard } from "@/features/progress/Leaderboard";

export const metadata: Metadata = { title: "League · CurryAF" };

export default function Page() {
  return <Leaderboard />;
}
