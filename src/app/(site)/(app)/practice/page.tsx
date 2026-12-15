import type { Metadata } from "next";
import { Library } from "@/features/practice/Library";

export const metadata: Metadata = { title: "Practice · CurryAF" };

export default function PracticePage() {
  return <Library />;
}
