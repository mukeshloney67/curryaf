import { LessonEditor } from "@/features/admin/LessonEditor";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LessonEditor id={decodeURIComponent(id)} />;
}
