import { handle, readQuery, requireAdmin } from "@/server/http";
import { learnerQuery, listLearners } from "@/server/admin/people";

export const dynamic = "force-dynamic";
export const GET = handle(async (req) => {
  await requireAdmin();
  return listLearners(readQuery(req, learnerQuery));
});
