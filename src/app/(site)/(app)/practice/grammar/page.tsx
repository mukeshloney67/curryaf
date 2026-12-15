import type { Metadata } from "next";
import { Grammar } from "@/features/practice/Grammar";

export const metadata: Metadata = { title: "Grammar · CurryAF" };

export default function GrammarPage() {
  return <Grammar />;
}
