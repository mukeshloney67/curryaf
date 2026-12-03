import { handle, requireAdmin } from "@/server/http";
import { approveClean } from "@/server/services/imports";
type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (_req, { params }: Ctx) => approveClean(await requireAdmin(), (await params).id));
