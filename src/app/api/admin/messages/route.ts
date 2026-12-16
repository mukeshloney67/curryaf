import { handle, readQuery, requireAdmin } from "@/server/http";
import { listMessages, messageQuery } from "@/server/admin/people";

export const dynamic = "force-dynamic";
export const GET = handle(async (req) => {
  await requireAdmin();
  return listMessages(readQuery(req, messageQuery));
});
