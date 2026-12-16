import { handle, limit, readJson, requireLearner } from "@/server/http";
import { trackServer } from "@/server/learn/analytics";
import { completeInput, completeLesson } from "@/server/learn/lessons";

export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const l = await requireLearner();
  await limit(`lesson:${l.user.id}`, 60, 600);
  const { id } = await params;
  const out = await completeLesson(l, id, await readJson(req, completeInput));
  await trackServer(l.user.id, "lesson_done", { lesson: id, stars: out.stars });
  return out;
});
