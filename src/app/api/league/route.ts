import { handle, requireLearner } from "@/server/http";
import { leagueView } from "@/server/learn/league";

export const dynamic = "force-dynamic";
export const GET = handle(async () => leagueView((await requireLearner()).user.id));
