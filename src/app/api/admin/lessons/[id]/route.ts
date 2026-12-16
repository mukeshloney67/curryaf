import { handle, readJson, requireAdmin } from "@/server/http";
import { getLesson, lessonInput, updateLesson } from "@/server/admin/content";

type Ctx = { params: Promise<{ id: string }> };
const idOf = async (c: Ctx) => decodeURIComponent((await c.params).id);

export const dynamic = "force-dynamic";
export const GET = handle(async (_req: Request, c: Ctx) => {
  await requireAdmin();
  return getLesson(await idOf(c));
});
export const PUT = handle(async (req: Request, c: Ctx) => updateLesson(await requireAdmin(), await idOf(c), await readJson(req, lessonInput)));
