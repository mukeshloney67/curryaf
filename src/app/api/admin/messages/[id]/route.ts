import { z } from "zod";
import { handle, readJson, requireAdmin } from "@/server/http";
import { markHandled } from "@/server/services/admin-content";
type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle(async (req, { params }: Ctx) => {
  await requireAdmin();
  const { handled } = await readJson(req, z.object({ handled: z.boolean() }));
  return markHandled(z.uuid().parse((await params).id), handled);
});
