import { z } from "zod";
import { handle, requireLearner } from "@/server/http";
import { accentPage } from "@/server/learn/pages";

export const dynamic = "force-dynamic";
export const GET = handle(async (_req: Request, { params }: { params: Promise<{ accent: string }> }) => {
  const accent = z.enum(["au", "uk", "us"]).parse((await params).accent);
  return accentPage(await requireLearner(), accent);
});
