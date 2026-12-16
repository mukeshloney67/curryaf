import type { Metadata } from "next";
import { PlayView } from "@/features/lesson/LessonPages";

export const metadata: Metadata = { title: "Lesson · CurryAF" };

export default async function PlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PlayView id={id} />;
}
