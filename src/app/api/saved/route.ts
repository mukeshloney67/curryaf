import { handle, requireLearner } from "@/server/http";
import { savedList } from "@/server/learn/account";

export const dynamic = "force-dynamic";
export const GET = handle(async () => ({ saved: await savedList((await requireLearner()).user.id) }));
