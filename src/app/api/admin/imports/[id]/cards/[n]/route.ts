import { handle, readJson, requireAdmin } from "@/server/http";
import { cardInput, decideCard } from "@/server/services/imports";

type Ctx = { params: Promise<{ id: string; n: string }> };

export const PUT = handle(async (req, { params }: Ctx) => {
  const v = await requireAdmin();
  const { id, n } = await params;
  return decideCard(v, id, Number(n), await readJson(req, cardInput));
});
