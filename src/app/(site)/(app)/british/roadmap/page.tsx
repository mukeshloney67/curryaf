import type { Metadata } from "next";
import { RoadmapPage } from "@/features/app/accent/AccentPage";

export const metadata: Metadata = { title: "British roadmap · CurryAF" };

export default function BritishRoadmapPage() {
  return <RoadmapPage id="uk" />;
}
