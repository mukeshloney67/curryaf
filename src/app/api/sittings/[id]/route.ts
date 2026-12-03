import { handle, readJson, requireStudent } from "@/server/http";
import { report, saveAnswer, saveInput } from "@/server/services/mocks";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** The report for a submitted paper. */
export const GET = handle(async (_req, { params }: Ctx) => report(await requireStudent(), (await params).id));

/** Saves one answer (or clears it, or marks it for review) as the student goes. */
export const PUT = handle(async (req, { params }: Ctx) => saveAnswer(await requireStudent(), (await params).id, await readJson(req, saveInput)));
