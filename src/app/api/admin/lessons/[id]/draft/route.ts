import { handle, limit, readJson, requireAdmin } from "@/server/http";
import { draftInput, draftLesson } from "@/server/admin/content";

type Ctx = { params: Promise<{ id: string }> };

/** Drafts steps for a lesson with AI. Nothing is saved until the admin saves the lesson. */
export const POST = handle(async (req: Request, c: Ctx) => {
  const v = await requireAdmin();
  await limit(`draft:${v.user.id}`, 20, 3600);
  return draftLesson(v, decodeURIComponent((await c.params).id), await readJson(req, draftInput));
});
