import { handle, readQuery, requireAdmin } from "@/server/http";
import { listOrders, orderQuery } from "@/server/admin/people";

export const dynamic = "force-dynamic";
export const GET = handle(async (req) => {
  await requireAdmin();
  return listOrders(readQuery(req, orderQuery));
});
