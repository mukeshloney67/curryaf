import { handle, requireLearner } from "@/server/http";
import { trackServer } from "@/server/learn/analytics";
import { finishConversation } from "@/server/learn/conversation";

export const POST = handle(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const l = await requireLearner();
  const out = await finishConversation(l, (await params).id);
  await trackServer(l.user.id, "conversation_done", { goalMet: out.goalMet });
  return out;
});
