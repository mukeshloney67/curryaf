import type { Metadata } from "next";
import { RoadmapPage } from "@/features/app/accent/AccentPage";

export const metadata: Metadata = { title: "American roadmap · CurryAF" };

export default function AmericanRoadmapPage() {
  return <RoadmapPage id="us" />;
}
