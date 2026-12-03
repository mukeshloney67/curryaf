import { handle, readJson, requireAdmin } from "@/server/http";
import { deleteMock, mockPatch, updateMock } from "@/server/services/admin-content";
type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handle(async (req, { params }: Ctx) => ({ mocks: await updateMock(await requireAdmin(), (await params).id, await readJson(req, mockPatch)) }));

export const DELETE = handle(async (_req, { params }: Ctx) => ({ mocks: await deleteMock(await requireAdmin(), (await params).id) }));
