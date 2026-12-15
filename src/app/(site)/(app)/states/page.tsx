import type { Metadata } from "next";
import { StatesGallery } from "@/features/states/StatesGallery";

export const metadata: Metadata = { title: "Screen states · CurryAF prototype", robots: { index: false } };

export default function StatesPage() {
  return <StatesGallery />;
}
