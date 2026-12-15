import type { Metadata } from "next";
import { PageIntro, PublicShell } from "@/features/site/PublicPage";
import { FaqView } from "./FaqView";

export const metadata: Metadata = { title: "FAQ · CurryAF" };

export default function FaqPage() {
  return (
    <PublicShell>
      <PageIntro title="Questions, answered" sub="How lessons work, picking an accent, your account and your data." />
      <FaqView />
    </PublicShell>
  );
}
