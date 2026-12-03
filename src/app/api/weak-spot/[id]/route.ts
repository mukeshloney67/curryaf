import { handle, readJson, requireStudent } from "@/server/http";
import { getWeakSpot, pickAnswer, pickInput } from "@/server/services/weakspot";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req, { params }: Ctx) => getWeakSpot(await requireStudent(), (await params).id));

export const PUT = handle(async (req, { params }: Ctx) => pickAnswer(await requireStudent(), (await params).id, await readJson(req, pickInput)));
