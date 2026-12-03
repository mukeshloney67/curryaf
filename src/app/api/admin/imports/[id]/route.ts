import { handle, requireAdmin } from "@/server/http";
import { deleteImport, getImport } from "@/server/services/imports";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req, { params }: Ctx) => {
  await requireAdmin();
  return getImport((await params).id);
});

export const DELETE = handle(async (_req, { params }: Ctx) => deleteImport(await requireAdmin(), (await params).id));
