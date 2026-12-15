import type { Metadata } from "next";
import { AccentPage } from "@/features/app/accent/AccentPage";

export const metadata: Metadata = { title: "British English · CurryAF" };

export default function BritishPage() {
  return <AccentPage id="uk" />;
}
