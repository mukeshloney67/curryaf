import type { Metadata } from "next";
import { PublicShell } from "@/features/site/PublicPage";
import type { AccentId } from "@/design/accents";
import { DemoView } from "./DemoView";

export const metadata: Metadata = { title: "Try a lesson · CurryAF" };

export default async function DemoPage({ searchParams }: { searchParams: Promise<{ accent?: string }> }) {
  const { accent } = await searchParams;
  const initial: AccentId = accent === "au" || accent === "us" || accent === "uk" ? accent : "uk";
  return (
    <PublicShell>
      <DemoView initial={initial} />
    </PublicShell>
  );
}
