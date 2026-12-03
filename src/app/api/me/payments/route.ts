import { handle, requireStudent } from "@/server/http";
import { payments } from "@/server/services/billing";

export const dynamic = "force-dynamic";

export const GET = handle(async () => ({ payments: await payments(await requireStudent()) }));
