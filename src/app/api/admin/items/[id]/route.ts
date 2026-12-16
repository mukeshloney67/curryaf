import { handle, readJson, requireAdmin } from "@/server/http";
import { deleteItem, getItem, itemInput, updateItem } from "@/server/admin/content";

type Ctx = { params: Promise<{ id: string }> };
const idOf = async (c: Ctx) => decodeURIComponent((await c.params).id);

export const dynamic = "force-dynamic";
export const GET = handle(async (_req: Request, c: Ctx) => {
  await requireAdmin();
  return getItem(await idOf(c));
});
export const PUT = handle(async (req: Request, c: Ctx) => updateItem(await requireAdmin(), await idOf(c), await readJson(req, itemInput)));
export const DELETE = handle(async (_req: Request, c: Ctx) => deleteItem(await requireAdmin(), await idOf(c)));
