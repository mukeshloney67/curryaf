import { handle, limit, readJson, requireLearner } from "@/server/http";
import { trackServer } from "@/server/learn/analytics";
import { createOrder, orderInput } from "@/server/services/billing";

export const POST = handle(async (req) => {
  const l = await requireLearner();
  await limit(`order:${l.user.id}`, 10, 600);
  const input = await readJson(req, orderInput);
  await trackServer(l.user.id, "checkout_start", { product: input.product });
  return createOrder(l, input);
});
