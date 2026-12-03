import { handle, requireStudent } from "@/server/http";
import { setSeat } from "@/server/services/mocks";
type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle(async (_req, { params }: Ctx) => setSeat(await requireStudent(), (await params).id, true));
export const DELETE = handle(async (_req, { params }: Ctx) => setSeat(await requireStudent(), (await params).id, false));
