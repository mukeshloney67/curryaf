import { handle, requireStudent } from "@/server/http";
import { submitWeakSpot } from "@/server/services/weakspot";
type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (_req, { params }: Ctx) => submitWeakSpot(await requireStudent(), (await params).id));
