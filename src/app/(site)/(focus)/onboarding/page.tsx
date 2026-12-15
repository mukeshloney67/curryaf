import type { Metadata } from "next";
import { Onboarding } from "@/features/onboarding/Onboarding";

export const metadata: Metadata = { title: "Get started · CurryAF" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ accent?: string }> }) {
  const { accent } = await searchParams;
  return <Onboarding initial={accent === "au" || accent === "uk" || accent === "us" ? accent : null} />;
}
