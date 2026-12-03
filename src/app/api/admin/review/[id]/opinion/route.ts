import { handle, requireAdmin } from "@/server/http";
import { secondOpinion } from "@/server/services/admin";

export const maxDuration = 120;
type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (_req, { params }: Ctx) => secondOpinion(await requireAdmin(), (await params).id));
