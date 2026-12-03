import { handle, requireStudent } from "@/server/http";
import { getQuiz } from "@/server/services/quiz";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req, { params }: Ctx) => getQuiz(await requireStudent(), (await params).id));
