import { handle, readJson, requireStudent } from "@/server/http";
import { startInput, startQuiz } from "@/server/services/quiz";

/** Starts (or, for today's daily drop, resumes) a quiz. */
export const POST = handle(async (req) => startQuiz(await requireStudent(), await readJson(req, startInput)));
