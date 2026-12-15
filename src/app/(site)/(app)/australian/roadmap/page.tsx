import type { Metadata } from "next";
import { RoadmapPage } from "@/features/app/accent/AccentPage";

export const metadata: Metadata = { title: "Australian roadmap · CurryAF" };

export default function AustralianRoadmapPage() {
  return <RoadmapPage id="au" />;
}
