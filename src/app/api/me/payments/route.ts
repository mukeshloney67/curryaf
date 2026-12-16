import { handle, requireUser } from "@/server/http";
import { payments } from "@/server/services/billing";

export const GET = handle(async () => ({ payments: await payments(await requireUser()) }));
