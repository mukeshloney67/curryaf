import { handle, requireAdmin } from "@/server/http";
import { listMessages } from "@/server/services/admin-content";

export const dynamic = "force-dynamic";

/** ?all=1 includes handled messages. */
export const GET = handle(async (req) => {
  await requireAdmin();
  return listMessages(!new URL(req.url).searchParams.get("all"));
});
