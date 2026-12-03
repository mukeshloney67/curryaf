import { after } from "next/server";
import { handle, requireAdmin } from "@/server/http";
import { readImport, startReading } from "@/server/services/imports";

/** Reading a long paper can take a few minutes; it carries on after this replies. */
export const maxDuration = 800;
type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (_req, { params }: Ctx) => {
  const v = await requireAdmin();
  const { id } = await params;
  const r = await startReading(id);
  after(() => readImport(id, v.user.id));
  return r;
});
