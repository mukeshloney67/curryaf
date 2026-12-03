import { handle, readJson, requireStudent } from "@/server/http";
import { power, powerInput } from "@/server/services/quiz";
type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (req, { params }: Ctx) => power(await requireStudent(), (await params).id, await readJson(req, powerInput)));
