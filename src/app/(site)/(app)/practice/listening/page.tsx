import type { Metadata } from "next";
import { Suspense } from "react";
import { Listening } from "@/features/practice/Listening";

export const metadata: Metadata = { title: "Listening · CurryAF" };

export default function ListeningPage() {
  return (
    <Suspense>
      <Listening />
    </Suspense>
  );
}
