import { handle, limit, readJson, requireLearner } from "@/server/http";
import { practiceInput, practiceSession } from "@/server/learn/activity";
import { practicePage } from "@/server/learn/pages";

export const dynamic = "force-dynamic";
export const GET = handle(async () => practicePage(await requireLearner()));

/** A finished practice session: results, time spent, and words marked as known. */
export const POST = handle(async (req) => {
  const l = await requireLearner();
  await limit(`practice:${l.user.id}`, 120, 600);
  return practiceSession(l, await readJson(req, practiceInput));
});
