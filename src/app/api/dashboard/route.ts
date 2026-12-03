import { handle, requireStudent } from "@/server/http";
import { dashboard } from "@/server/services/progress";
import { mistakeIds } from "@/server/services/quiz";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const s = await requireStudent();
  const [dash, mistakes] = await Promise.all([dashboard(s), mistakeIds(s.user.id)]);
  return { ...dash, mistakes: mistakes.length };
});
