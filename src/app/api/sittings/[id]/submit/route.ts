import { handle, requireStudent } from "@/server/http";
import { submitMock } from "@/server/services/mocks";
type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (_req, { params }: Ctx) => submitMock(await requireStudent(), (await params).id));
