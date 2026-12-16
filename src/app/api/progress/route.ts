import { handle, requireLearner } from "@/server/http";
import { progressPage } from "@/server/learn/pages";

export const dynamic = "force-dynamic";
export const GET = handle(async () => progressPage(await requireLearner()));
