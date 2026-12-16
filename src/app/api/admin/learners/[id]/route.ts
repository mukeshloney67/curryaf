import { handle, readJson, requireAdmin } from "@/server/http";
import { roleInput, setRole } from "@/server/admin/people";

type Ctx = { params: Promise<{ id: string }> };
export const PUT = handle(async (req: Request, c: Ctx) => {
  const v = await requireAdmin();
  const { role } = await readJson(req, roleInput);
  return setRole(v, decodeURIComponent((await c.params).id), role);
});
