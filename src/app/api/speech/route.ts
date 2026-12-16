import { handle, limit, readJson, requireLearner } from "@/server/http";
import { recordSpeech, speechInput } from "@/server/learn/activity";

/** A speaking attempt: scored from the transcript, saved, and counted. */
export const POST = handle(async (req) => {
  const l = await requireLearner();
  await limit(`speech:${l.user.id}`, 120, 600);
  return recordSpeech(l, await readJson(req, speechInput));
});
