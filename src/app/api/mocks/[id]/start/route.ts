import { handle, requireStudent } from "@/server/http";
import { startMock } from "@/server/services/mocks";
type Ctx = { params: Promise<{ id: string }> };

/** Opens the paper (or carries on with an unfinished sitting). */
export const POST = handle(async (_req, { params }: Ctx) => startMock(await requireStudent(), (await params).id));
