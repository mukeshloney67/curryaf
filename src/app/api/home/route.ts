import { handle, requireLearner } from "@/server/http";
import { homePage } from "@/server/learn/pages";

export const dynamic = "force-dynamic";
export const GET = handle(async () => homePage(await requireLearner()));
