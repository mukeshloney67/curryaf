import { handle, limit, readJson, requireLearner } from "@/server/http";
import { takeTurn, turnInput } from "@/server/learn/conversation";

export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const l = await requireLearner();
  await limit(`chat-turn:${l.user.id}`, 60, 600);
  return takeTurn(l, (await params).id, await readJson(req, turnInput));
});
