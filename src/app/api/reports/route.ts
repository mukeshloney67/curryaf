import { z } from "zod";
import { getViewer, handle, limit, readJson, readQuery, requireUser } from "@/server/http";
import { report, reportedIds, reportInput, unreport } from "@/server/services/content";

export const dynamic = "force-dynamic";

/** The questions this student has reported and are still open. */
export const GET = handle(async () => {
  const v = await getViewer();
  return { ids: v ? await reportedIds(v) : [] };
});

export const POST = handle(async (req) => {
  const v = await requireUser();
  await limit(`report:${v.user.id}`, 20, 3600);
  return report(v, await readJson(req, reportInput));
});

export const DELETE = handle(async (req) => {
  const { questionId } = readQuery(req, z.object({ questionId: z.string().min(1).max(40) }));
  return unreport(await requireUser(), questionId);
});
