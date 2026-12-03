import { handle, requireAdmin } from "@/server/http";
import { reviewQueue } from "@/server/services/admin";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  await requireAdmin();
  return reviewQueue();
});
