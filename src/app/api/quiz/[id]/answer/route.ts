import { handle, readJson, requireStudent } from "@/server/http";
import { answer, answerInput } from "@/server/services/quiz";
type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (req, { params }: Ctx) => answer(await requireStudent(), (await params).id, await readJson(req, answerInput)));
