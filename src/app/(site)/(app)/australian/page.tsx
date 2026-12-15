import type { Metadata } from "next";
import { AccentPage } from "@/features/app/accent/AccentPage";

export const metadata: Metadata = { title: "Australian English · CurryAF" };

export default function AustralianPage() {
  return <AccentPage id="au" />;
}
