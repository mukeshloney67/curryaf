import type { Metadata } from "next";
import { LessonDetail } from "@/features/lesson/LessonPages";

export const metadata: Metadata = { title: "Lesson · CurryAF" };

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LessonDetail id={id} />;
}
