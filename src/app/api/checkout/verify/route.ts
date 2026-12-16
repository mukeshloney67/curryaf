import { handle, readJson, requireLearner } from "@/server/http";
import { trackServer } from "@/server/learn/analytics";
import { verifyInput, verifyPayment } from "@/server/services/billing";

export const POST = handle(async (req) => {
  const l = await requireLearner();
  const out = await verifyPayment(l, await readJson(req, verifyInput));
  await trackServer(l.user.id, "plus_bought");
  return out;
});
