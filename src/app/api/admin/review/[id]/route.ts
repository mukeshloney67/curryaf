import { handle, readJson, requireAdmin } from "@/server/http";
import { decideReview, reviewAction } from "@/server/services/admin";
type Ctx = { params: Promise<{ id: string }> };

/** keep · fixed · approve · remove */
export const POST = handle(async (req, { params }: Ctx) => decideReview(await requireAdmin(), (await params).id, await readJson(req, reviewAction)));
