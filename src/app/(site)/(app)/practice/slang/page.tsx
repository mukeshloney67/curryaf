import type { Metadata } from "next";
import { Suspense } from "react";
import { Slang } from "@/features/practice/Slang";

export const metadata: Metadata = { title: "Slang and expressions · CurryAF" };

export default function SlangPage() {
  return (
    <Suspense>
      <Slang />
    </Suspense>
  );
}
