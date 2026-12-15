import type { Metadata } from "next";
import { accentFromSlug } from "@/design/accents";
import { JoinView } from "./JoinView";

export const metadata: Metadata = { title: "Create your account · CurryAF" };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ accent?: string }> }) {
  const { accent } = await searchParams;
  const a = accent === "au" || accent === "uk" || accent === "us" ? accent : accent ? accentFromSlug(accent) : null;
  return (
    <main id="main">
      <JoinView initial={a} />
    </main>
  );
}
