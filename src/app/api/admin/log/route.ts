import { handle, requireAdmin } from "@/server/http";
import { recentLog } from "@/server/services/admin";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  await requireAdmin();
  return { log: await recentLog(30) };
});
