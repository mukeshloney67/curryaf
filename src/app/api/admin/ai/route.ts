import { handle, readJson, requireAdmin } from "@/server/http";
import { aiInput, aiPage, saveAI } from "@/server/admin/ai";

export const dynamic = "force-dynamic";
export const GET = handle(async () => {
  await requireAdmin();
  return aiPage();
});
export const PUT = handle(async (req) => saveAI(await requireAdmin(), await readJson(req, aiInput)));
