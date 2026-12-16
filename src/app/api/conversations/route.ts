import { handle, limit, readJson, requireLearner } from "@/server/http";
import { trackServer } from "@/server/learn/analytics";
import { startConversation, startInput } from "@/server/learn/conversation";

export const POST = handle(async (req) => {
  const l = await requireLearner();
  await limit(`chat-start:${l.user.id}`, 20, 3600);
  const out = await startConversation(l, await readJson(req, startInput));
  await trackServer(l.user.id, "conversation_start", { scenario: out.scenarioId, mode: out.mode });
  return out;
});
