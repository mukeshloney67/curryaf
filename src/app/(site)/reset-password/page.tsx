import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetView } from "./ResetView";

export const metadata: Metadata = { title: "Choose a new password · CurryAF", robots: { index: false } };

export default function ResetPage() {
  return (
    <main id="main">
      <Suspense>
        <ResetView />
      </Suspense>
    </main>
  );
}
