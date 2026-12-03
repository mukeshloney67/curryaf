import { handle, readJson, requireAdmin } from "@/server/http";
import { examInput, listExams, saveExam } from "@/server/services/admin-content";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  await requireAdmin();
  return { exams: await listExams() };
});

export const PUT = handle(async (req) => ({ exams: await saveExam(await requireAdmin(), await readJson(req, examInput)) }));
