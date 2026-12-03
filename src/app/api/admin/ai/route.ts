import { handle, readJson, requireAdmin } from "@/server/http";
import { aiInput, aiPanel, saveAI } from "@/server/services/admin-content";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  await requireAdmin();
  return aiPanel();
});

export const PUT = handle(async (req) => saveAI(await requireAdmin(), await readJson(req, aiInput)));
