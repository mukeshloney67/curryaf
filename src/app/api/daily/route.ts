import { handle, requireLearner } from "@/server/http";
import { daily } from "@/server/learn/daily";

export const dynamic = "force-dynamic";
export const GET = handle(async () => daily(await requireLearner()));
