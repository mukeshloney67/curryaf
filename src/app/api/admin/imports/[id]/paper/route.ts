import { z } from "zod";
import { handle, readJson, requireAdmin } from "@/server/http";
import { paperFromImport } from "@/server/services/imports";
type Ctx = { params: Promise<{ id: string }> };

/** Makes a past-paper mock from the import's approved questions. */
export const POST = handle(async (req, { params }: Ctx) => {
  const v = await requireAdmin();
  const { minutes, pro } = await readJson(req, z.object({ minutes: z.number().int().min(5).max(180).default(60), pro: z.boolean().default(false) }));
  return paperFromImport(v, (await params).id, minutes, pro);
});
