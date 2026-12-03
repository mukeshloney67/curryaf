import { handle, readJson, requireAdmin } from "@/server/http";
import { getQuestion, questionInput, removeQuestions, updateQuestion } from "@/server/services/admin";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req, { params }: Ctx) => {
  await requireAdmin();
  return getQuestion((await params).id);
});

export const PUT = handle(async (req, { params }: Ctx) => updateQuestion(await requireAdmin(), (await params).id, await readJson(req, questionInput)));

export const DELETE = handle(async (_req, { params }: Ctx) => removeQuestions(await requireAdmin(), [(await params).id]));
