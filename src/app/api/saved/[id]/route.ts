import { handle, requireLearner } from "@/server/http";
import { setSaved } from "@/server/learn/account";
import { trackServer } from "@/server/learn/analytics";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle(async (_req: Request, { params }: Ctx) => {
  const l = await requireLearner();
  const id = decodeURIComponent((await params).id);
  const out = await setSaved(l.user.id, id, true);
  await trackServer(l.user.id, "word_saved", { item: id });
  return out;
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => setSaved((await requireLearner()).user.id, decodeURIComponent((await params).id), false));
