import { z } from "zod";
import { handle, readJson, readQuery, requireAdmin } from "@/server/http";
import { bulkInput, bulkUpdate, createQuestion, listQuery, listQuestions, questionInput, removeQuestions } from "@/server/services/admin";

export const dynamic = "force-dynamic";

/** Search and page through the bank. */
export const GET = handle(async (req) => {
  await requireAdmin();
  return listQuestions(readQuery(req, listQuery));
});

export const POST = handle(async (req) => createQuestion(await requireAdmin(), await readJson(req, questionInput)));

/** Change the subject, topic or status of many questions at once. */
export const PATCH = handle(async (req) => bulkUpdate(await requireAdmin(), await readJson(req, bulkInput)));

/** ?ids=0412,0233 */
export const DELETE = handle(async (req) => {
  const v = await requireAdmin();
  const { ids } = readQuery(req, z.object({ ids: z.string().min(1).max(5000) }));
  return removeQuestions(v, ids.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 500));
});
