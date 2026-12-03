import { handle, requireStudent } from "@/server/http";
import { listMocks } from "@/server/services/mocks";

export const dynamic = "force-dynamic";

export const GET = handle(async () => listMocks(await requireStudent()));
