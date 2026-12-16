import { handle, requireAdmin } from "@/server/http";
import { overview } from "@/server/admin/overview";

export const dynamic = "force-dynamic";
export const GET = handle(async () => {
  await requireAdmin();
  return overview();
});
