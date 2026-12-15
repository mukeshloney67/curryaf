import type { Metadata } from "next";
import { Vocabulary } from "@/features/practice/Vocabulary";

export const metadata: Metadata = { title: "Flashcards · CurryAF" };

export default function VocabularyPage() {
  return <Vocabulary />;
}
