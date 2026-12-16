import { handle, limit, readJson, requireLearner } from "@/server/http";
import { feedbackInput, freeTalkFeedback } from "@/server/learn/feedback";

/** Feedback on a free-talk answer. */
export const POST = handle(async (req) => {
  const l = await requireLearner();
  await limit(`feedback:${l.user.id}`, 20, 600);
  return freeTalkFeedback(l, await readJson(req, feedbackInput));
});
