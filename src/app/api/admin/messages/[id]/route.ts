import { handle, readJson, requireAdmin } from "@/server/http";
import { handledInput, setHandled } from "@/server/admin/people";

type Ctx = { params: Promise<{ id: string }> };
export const PUT = handle(async (req: Request, c: Ctx) => {
  const v = await requireAdmin();
  const { handled } = await readJson(req, handledInput);
  return setHandled(v, decodeURIComponent((await c.params).id), handled);
});
