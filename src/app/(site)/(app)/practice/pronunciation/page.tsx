import type { Metadata } from "next";
import { Suspense } from "react";
import { Pronunciation } from "@/features/practice/Pronunciation";

export const metadata: Metadata = { title: "Pronunciation · CurryAF" };

export default function PronunciationPage() {
  return (
    <Suspense>
      <Pronunciation />
    </Suspense>
  );
}
