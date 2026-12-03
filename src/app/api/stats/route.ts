import { handle, requireStudent } from "@/server/http";
import { stats } from "@/server/services/progress";

export const dynamic = "force-dynamic";

export const GET = handle(async () => stats(await requireStudent()));
