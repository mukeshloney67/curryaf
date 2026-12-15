import type { Metadata } from "next";
import { AccentPage } from "@/features/app/accent/AccentPage";

export const metadata: Metadata = { title: "American English · CurryAF" };

export default function AmericanPage() {
  return <AccentPage id="us" />;
}
