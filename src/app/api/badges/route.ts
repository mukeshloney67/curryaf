import { handle, requireLearner } from "@/server/http";
import { listBadges } from "@/server/learn/badges";

export const dynamic = "force-dynamic";
export const GET = handle(async () => ({ badges: await listBadges((await requireLearner()).user.id) }));
