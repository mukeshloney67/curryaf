import { handle, readJson, requireAdmin } from "@/server/http";
import { createMock, listAdminMocks, newMockInput } from "@/server/services/admin-content";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  await requireAdmin();
  return { mocks: await listAdminMocks() };
});

export const POST = handle(async (req) => ({ mocks: await createMock(await requireAdmin(), await readJson(req, newMockInput)) }));
