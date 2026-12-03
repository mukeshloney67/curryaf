import { handle, limit, readJson, requireStudent } from "@/server/http";
import { createOrder, orderInput } from "@/server/services/billing";

export const POST = handle(async (req) => {
  const s = await requireStudent();
  await limit(`order:${s.user.id}`, 10, 600);
  return createOrder(s, await readJson(req, orderInput));
});
