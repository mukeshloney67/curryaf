import { handle, readJson, requireAdmin } from "@/server/http";
import { unitInput, updateUnit } from "@/server/admin/content";

type Ctx = { params: Promise<{ id: string }> };
export const PUT = handle(async (req: Request, c: Ctx) => updateUnit(await requireAdmin(), decodeURIComponent((await c.params).id), await readJson(req, unitInput)));
